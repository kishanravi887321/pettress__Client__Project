import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  generateTokenPair,
  hashRefreshTokenId,
  verifyAccessToken,
  verifyRefreshToken,
} from '../services/token.service.js';

test('generates scoped tokens and distinct refresh-token identifiers', async () => {
  const pair = await generateTokenPair({
    _id: '507f1f77bcf86cd799439011',
    email: 'user@example.com',
  });

  const accessClaims = await verifyAccessToken(pair.accessToken);
  const refreshClaims = await verifyRefreshToken(pair.refreshToken);

  assert.equal(accessClaims.userId, '507f1f77bcf86cd799439011');
  assert.equal(accessClaims.email, 'user@example.com');
  assert.equal(refreshClaims.userId, accessClaims.userId);
  assert.notEqual(pair.accessToken, pair.refreshToken);
  assert.ok(pair.refreshTokenExpiresAt > pair.accessTokenExpiresAt);
  assert.notEqual(hashRefreshTokenId(refreshClaims.refreshTokenId), refreshClaims.refreshTokenId);
});

test('rejects a refresh token when given an access token', async () => {
  const pair = await generateTokenPair({
    _id: '507f1f77bcf86cd799439011',
    email: 'user@example.com',
  });

  await assert.rejects(verifyRefreshToken(pair.accessToken), { statusCode: 401 });
});
