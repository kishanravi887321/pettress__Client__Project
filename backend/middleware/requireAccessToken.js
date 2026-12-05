import { verifyAccessToken } from '../services/token.service.js';
import { AppError } from '../utils/AppError.js';

export async function requireAccessToken(req, _res, next) {
  const authorization = req.headers.authorization;
  const match = typeof authorization === 'string'
    ? /^Bearer\s+(\S+)$/i.exec(authorization)
    : null;

  if (!match) {
    throw new AppError(401, 'A valid access token is required.');
  }

  req.auth = await verifyAccessToken(match[1]);
  next();
}
