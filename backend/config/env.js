import 'dotenv/config';

const nodeEnv = process.env.NODE_ENV ?? 'development';
const port = Number(process.env.PORT ?? 64321);
const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS ?? 0);
const configuredCorsOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const corsOrigins = [...new Set([
  ...configuredCorsOrigins,
  'https://frontend-alpha-nine-1o117d4rt4.vercel.app',
  'https://www.hisabpro.online',
  'https://hisabpro.online',
  'https://ticket-theta-neon.vercel.app',
  'http://52.64.20.244:5173/',
  'http://test.hisabpro.online:5173',
  'http://test.hisabpro.online',
])];

const mongodbUri = process.env.MONGODB_URI;
const databaseName = process.env.DATABASE_NAME;
const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const accessTokenSecret = process.env.ACCESS_TOKEN_SECRET?.trim();
const refreshTokenSecret = process.env.REFRESH_TOKEN_SECRET?.trim();
const accessTokenExpiration = process.env.ACCESS_TOKEN_EXPIRATION?.trim();
const refreshTokenExpiration = process.env.REFRESH_TOKEN_EXPIRATION?.trim();

function getTokenExpirationSeconds(value, name) {
  const match = /^([1-9]\d*)(s|m|h|d)$/.exec(value ?? '');
  if (!match) {
    throw new Error(`${name} must be a positive duration such as 15m or 7d.`);
  }

  const unitSeconds = {
    s: 1,
    m: 60,
    h: 60 * 60,
    d: 24 * 60 * 60,
  }[match[2]];
  const seconds = Number(match[1]) * unitSeconds;
  if (!Number.isSafeInteger(seconds)) {
    throw new Error(`${name} is too large.`);
  }

  return seconds;
}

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

if (nodeEnv === 'production' && (!mongodbUri || !databaseName)) {
  throw new Error('MONGODB_URI and DATABASE_NAME are required in production.');
}

if (!googleClientId) {
  throw new Error('GOOGLE_CLIENT_ID must be configured.');
}

if (
  !accessTokenSecret
  || Buffer.byteLength(accessTokenSecret, 'utf8') < 32
  || !refreshTokenSecret
  || Buffer.byteLength(refreshTokenSecret, 'utf8') < 32
) {
  throw new Error('Access and refresh token secrets must each be at least 32 bytes.');
}

if (accessTokenSecret === refreshTokenSecret) {
  throw new Error('Access and refresh token secrets must be different.');
}

const accessTokenExpirationSeconds = getTokenExpirationSeconds(
  accessTokenExpiration,
  'ACCESS_TOKEN_EXPIRATION',
);
const refreshTokenExpirationSeconds = getTokenExpirationSeconds(
  refreshTokenExpiration,
  'REFRESH_TOKEN_EXPIRATION',
);

if (refreshTokenExpirationSeconds <= accessTokenExpirationSeconds) {
  throw new Error('REFRESH_TOKEN_EXPIRATION must be longer than ACCESS_TOKEN_EXPIRATION.');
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
  accessTokenExpirationSeconds,
  refreshTokenExpirationSeconds,
});
