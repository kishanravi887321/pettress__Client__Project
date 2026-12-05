import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env.js';
import { User } from '../models/user.model.js';
import { AppError } from '../utils/AppError.js';

const googleClient = new OAuth2Client();
const networkErrorCodes = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ENOTFOUND',
  'ETIMEDOUT',
]);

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
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  )
    .select('email profileUrl createdAt')
    .lean();

  return {
    email: user.email,
    profileUrl: user.profileUrl,
    createdAt: user.createdAt,
  };
}
