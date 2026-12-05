import { createHash, randomUUID } from 'node:crypto';
import { jwtVerify, SignJWT } from 'jose';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const issuer = 'train-info-api';
const audience = 'train-info-client';
const accessKey = new TextEncoder().encode(env.accessTokenSecret);
const refreshKey = new TextEncoder().encode(env.refreshTokenSecret);

export async function generateTokenPair(user) {
  const issuedAt = Math.floor(Date.now() / 1000);
  const accessTokenExpiresAt = issuedAt + env.accessTokenExpirationSeconds;
  const refreshTokenExpiresAt = issuedAt + env.refreshTokenExpirationSeconds;
  const refreshTokenId = randomUUID();

  const accessToken = await new SignJWT({
    email: user.email,
    tokenUse: 'access',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(issuer)
    .setAudience(audience)
    .setSubject(String(user._id))
    .setIssuedAt(issuedAt)
    .setExpirationTime(accessTokenExpiresAt)
    .sign(accessKey);

  const refreshToken = await new SignJWT({ tokenUse: 'refresh' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(issuer)
    .setAudience(audience)
    .setSubject(String(user._id))
    .setJti(refreshTokenId)
    .setIssuedAt(issuedAt)
    .setExpirationTime(refreshTokenExpiresAt)
    .sign(refreshKey);

  return {
    accessToken,
    refreshToken,
    refreshTokenId,
    accessTokenExpiresAt: new Date(accessTokenExpiresAt * 1000),
    refreshTokenExpiresAt: new Date(refreshTokenExpiresAt * 1000),
  };
}

export async function verifyRefreshToken(token) {
  let payload;
  try {
    ({ payload } = await jwtVerify(token, refreshKey, {
      algorithms: ['HS256'],
      issuer,
      audience,
    }));
  } catch {
    throw new AppError(401, 'Refresh token is invalid or expired.');
  }

  if (
    payload.tokenUse !== 'refresh'
    || typeof payload.sub !== 'string'
    || typeof payload.jti !== 'string'
  ) {
    throw new AppError(401, 'Refresh token is invalid or expired.');
  }

  return {
    userId: payload.sub,
    refreshTokenId: payload.jti,
  };
}

export async function verifyAccessToken(token) {
  let payload;
  try {
    ({ payload } = await jwtVerify(token, accessKey, {
      algorithms: ['HS256'],
      issuer,
      audience,
    }));
  } catch {
    throw new AppError(401, 'Access token is invalid or expired.');
  }

  if (
    payload.tokenUse !== 'access'
    || typeof payload.sub !== 'string'
    || typeof payload.email !== 'string'
  ) {
    throw new AppError(401, 'Access token is invalid or expired.');
  }

  return {
    userId: payload.sub,
    email: payload.email,
  };
}

export function hashRefreshTokenId(refreshTokenId) {
  return createHash('sha256').update(refreshTokenId).digest('hex');
}
