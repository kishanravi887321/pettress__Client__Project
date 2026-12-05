import 'dotenv/config';

const nodeEnv = process.env.NODE_ENV ?? 'development';
const port = Number(process.env.PORT ?? 5000);
const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS ?? 0);
const corsOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
  
const mongodbUri = process.env.MONGODB_URI;
const databaseName = process.env.DATABASE_NAME;
const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const accessTokenSecret = process.env.ACCESS_TOKEN_SECRET?.trim();
const refreshTokenSecret = process.env.REFRESH_TOKEN_SECRET?.trim();
const accessTokenExpiration = process.env.ACCESS_TOKEN_EXPIRATION?.trim();
const refreshTokenExpiration = process.env.REFRESH_TOKEN_EXPIRATION?.trim();
  

if (!['development', 'test', 'production'].includes(nodeEnv)) {
  throw new Error('NODE_ENV must be development, test, or production.');
}

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

if (!Number.isInteger(trustProxyHops) || trustProxyHops < 0) {
  throw new Error('TRUST_PROXY_HOPS must be a non-negative integer.');
}

if (corsOrigins.length === 0) {
  throw new Error('CORS_ORIGIN must contain at least one allowed origin.');
}

if (mongodbUri && !/^mongodb(?:\+srv)?:\/\/\S+$/.test(mongodbUri)) {
  throw new Error('MONGODB_URI must be a valid MongoDB connection URI.');
}

if (Boolean(mongodbUri) !== Boolean(databaseName)) {
  throw new Error('MONGODB_URI and DATABASE_NAME must both be configured.');
}

if (!googleClientId) {
  throw new Error('GOOGLE_CLIENT_ID must be configured.');
}

export const env = Object.freeze({
  nodeEnv,
  port,
  trustProxyHops,
  corsOrigins,
  mongodbUri,
  databaseName,
  googleClientId,
  accessTokenSecret,
  refreshTokenSecret,
  accessTokenExpiration,
  refreshTokenExpiration,
});
