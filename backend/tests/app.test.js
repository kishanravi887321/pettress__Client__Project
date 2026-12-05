import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import app from '../app.js';
import { Agent } from '../models/agent.model.js';
import { generateTokenPair } from '../services/token.service.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test('health endpoint returns service status', async () => {
  const response = await fetch(`${baseUrl}/api/v1/health`, {
    headers: { origin: 'http://localhost:5173' },
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  assert.equal(response.headers.get('access-control-allow-credentials'), 'true');
  assert.equal(response.headers.get('x-powered-by'), null);
  assert.equal(body.data.status, 'ok');
  assert.equal(typeof body.data.timestamp, 'string');
  assert.equal(typeof body.data.uptime, 'number');
});

test('CORS rejects origins outside the configured allowlist', async () => {
  const response = await fetch(`${baseUrl}/api/v1/health`, {
    headers: { origin: 'https://untrusted.example' },
  });
  const body = await response.json();

  assert.equal(response.status, 403);
  assert.equal(body.error.message, 'Origin is not allowed by CORS.');
});

test('unknown routes return a consistent not-found response', async () => {
  const response = await fetch(`${baseUrl}/api/v1/unknown`);
  const body = await response.json();

  assert.equal(response.status, 404);
  assert.match(body.error.message, /not found/i);
});

test('invalid JSON returns a client error response', async () => {
  const response = await fetch(`${baseUrl}/api/v1/health`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{invalid',
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error.message, 'Request body contains invalid JSON.');
});

test('Google sign-in rejects requests without a credential', async () => {
  const response = await fetch(`${baseUrl}/api/v1/auth/google`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error.message, 'Google credential is required.');
});

test('agent data endpoints require a bearer access token', async () => {
  const response = await fetch(`${baseUrl}/api/v1/agents`);
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.error.message, 'A valid access token is required.');
});

test('agent list is scoped to the email in the verified access token', async () => {
  const originalFind = Agent.find;
  let query;
  Agent.find = (filter) => {
    query = filter;
    return {
      sort() {
        return this;
      },
      select() {
        return this;
      },
      async lean() {
        return [];
      },
    };
  };

  try {
    const tokenPair = await generateTokenPair({
      _id: 'test-user-id',
      email: 'account@example.com',
    });
    const response = await fetch(`${baseUrl}/api/v1/agents`, {
      headers: { authorization: `Bearer ${tokenPair.accessToken}` },
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body.data.agents, []);
    assert.deepEqual(query, { ownerEmail: 'account@example.com' });
  } finally {
    Agent.find = originalFind;
  }
});

test('refresh endpoint requires the HttpOnly refresh cookie', async () => {
  const response = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
    method: 'POST',
    headers: { origin: 'http://localhost:5173' },
  });
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.error.message, 'Refresh token is required.');
});

test('logout clears the refresh cookie when no session exists', async () => {
  const response = await fetch(`${baseUrl}/api/v1/auth/logout`, {
    method: 'POST',
    headers: { origin: 'http://localhost:5173' },
  });

  assert.equal(response.status, 204);
  assert.match(response.headers.get('set-cookie'), /HttpOnly/i);
  assert.match(response.headers.get('set-cookie'), /Path=\/api\/v1\/auth/i);
});
