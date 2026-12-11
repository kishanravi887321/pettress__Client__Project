import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env.js';
import { RefreshSession } from '../models/refreshSession.model.js';
import { User } from '../models/user.model.js';
import { AppError } from '../utils/AppError.js';
import {
  generateTokenPair,
  hashRefreshTokenId,
  verifyRefreshToken,
} from './token.service.js';

const googleClient = new OAuth2Client();
const networkErrorCodes = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ENOTFOUND',
  'ETIMEDOUT',
]);

function getPublicUser(user) {
  return {
    email: user.email,
    profileUrl: user.profileUrl,
    createdAt: user.createdAt,
  };
}

async function createRefreshSession(user) {
  const tokens = await generateTokenPair(user);
  await RefreshSession.create({
    userId: user._id,
    tokenIdHash: hashRefreshTokenId(tokens.refreshTokenId),
    expiresAt: tokens.refreshTokenExpiresAt,
  });

  return {
    user: getPublicUser(user),
    ...tokens,
  };
}

export async function LoginUpdateByGoogle(credential) {
  if (typeof credential !== 'string' || credential.trim() === '') {
    throw new AppError(400, 'Google credential is required.');
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: env.googleClientId,
    });
    payload = ticket.getPayload();
  } catch (error) {
    if (
      error
      && typeof error === 'object'
      && 'code' in error
      && networkErrorCodes.has(error.code)
    ) {
      throw error;
    }

    throw new AppError(401, 'Google credential is invalid or expired.');
  }

  if (!payload?.email || payload.email_verified !== true) {
    throw new AppError(401, 'A verified Google email is required.');
  }

  const email = payload.email.trim().toLowerCase();
  
  if(email!== 'kishanravi887321@gmail.com' ||  email!=='kumarjoshi505@gmail.com')
    throw new AppError(401, 'You are not authorized to access this resource.');

  const update = {
    $setOnInsert: { email },
  };
  if (typeof payload.picture === 'string' && payload.picture.length > 0) {
    update.$set = { profileUrl: payload.picture };
  }

  const user = await User.findOneAndUpdate(
    { email },
    update,
    {
      returnDocument: 'after',
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  )
    .select('email profileUrl createdAt')
    .lean();

  return createRefreshSession(user);
}

export async function refreshAuthSession(refreshToken) {
  if (typeof refreshToken !== 'string' || refreshToken.trim() === '') {
    throw new AppError(401, 'Refresh token is required.');
  }

  const tokenClaims = await verifyRefreshToken(refreshToken);
  const tokenIdHash = hashRefreshTokenId(tokenClaims.refreshTokenId);
  const now = new Date();
  const session = await RefreshSession.findOne({
    userId: tokenClaims.userId,
    tokenIdHash,
    expiresAt: { $gt: now },
  });

  if (!session) {
    throw new AppError(401, 'Refresh session is invalid or expired.');
  }

  const user = await User.findById(tokenClaims.userId)
    .select('email profileUrl createdAt')
    .lean();
  if (!user) {
    await RefreshSession.deleteOne({ _id: session._id });
    throw new AppError(401, 'Refresh session is invalid or expired.');
  }

  const tokens = await generateTokenPair(user);
  const rotatedSession = await RefreshSession.findOneAndUpdate(
    {
      _id: session._id,
      tokenIdHash,
      expiresAt: { $gt: now },
    },
    {
      $set: {
        tokenIdHash: hashRefreshTokenId(tokens.refreshTokenId),
        expiresAt: tokens.refreshTokenExpiresAt,
      },
    },
    { returnDocument: 'after', runValidators: true },
  );

  if (!rotatedSession) {
    throw new AppError(401, 'Refresh session has already been used.');
  }

  return {
    user: getPublicUser(user),
    ...tokens,
  };
}

export async function revokeRefreshSession(refreshToken) {
  if (typeof refreshToken !== 'string' || refreshToken.trim() === '') {
    return;
  }

  let tokenClaims;
  try {
    tokenClaims = await verifyRefreshToken(refreshToken);
  } catch (error) {
    if (error instanceof AppError && error.statusCode === 401) {
      return;
    }

    throw error;
  }

  await RefreshSession.deleteOne({
    userId: tokenClaims.userId,
    tokenIdHash: hashRefreshTokenId(tokenClaims.refreshTokenId),
  });
}
