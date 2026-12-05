import { env } from '../config/env.js';
import {
  LoginUpdateByGoogle,
  refreshAuthSession,
  revokeRefreshSession,
} from '../services/auth.service.js';

const refreshCookieName = 'refreshToken';
const refreshCookiePath = '/api/v1/auth';

function getRefreshCookieOptions() {
  return {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    path: refreshCookiePath,
  };
}

function sendAuthResponse(res, result) {
  res.cookie(refreshCookieName, result.refreshToken, {
    ...getRefreshCookieOptions(),
    expires: result.refreshTokenExpiresAt,
  });
  res.status(200).json({
    data: {
      user: result.user,
      accessToken: result.accessToken,
      accessTokenExpiresAt: result.accessTokenExpiresAt,
    },
  });
}

export async function loginWithGoogle(req, res) {
  const result = await LoginUpdateByGoogle(req.body?.credential);
  sendAuthResponse(res, result);
}

export async function refreshSession(req, res) {
  const result = await refreshAuthSession(req.cookies?.[refreshCookieName]);
  sendAuthResponse(res, result);
}

export async function logout(req, res) {
  await revokeRefreshSession(req.cookies?.[refreshCookieName]);
  res.clearCookie(refreshCookieName, getRefreshCookieOptions());
  res.status(204).end();
}
