import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { connectToDatabase } from './dbs/mongo.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import apiRoute from './routes/api.route.js';
import { AppError } from './utils/AppError.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', env.trustProxyHops);

app.use(helmet({
  strictTransportSecurity: env.nodeEnv === 'production' ? undefined : false,
}));
app.use(cors({
  credentials: true,
  origin(origin, callback) {
    if (!origin || env.corsOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new AppError(403, 'Origin is not allowed by CORS.'));
  },
}));
app.use(compression());
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler(_req, _res, next) {
    next(new AppError(429, 'Too many requests. Please try again later.'));
  },
}));

app.use(async (_req, _res, next) => {
  if (!process.env.VERCEL) {
    next();
    return;
  }

  try {
    await connectToDatabase();
    next();
  } catch (error) {
    next(error);
  }
});

app.use('/api/v1', apiRoute);
app.use(notFound);
app.use(errorHandler);

export default app;