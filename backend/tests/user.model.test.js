import assert from 'node:assert/strict';
import { test } from 'node:test';
import { User } from '../models/user.model.js';

test('normalizes email and applies user field defaults', async () => {
  const user = new User({
    email: '  Kishan@Example.com  ',
    passwordHash: 'scrypt$stored-hash',
  });

  await user.validate();

  assert.equal(user.email, 'kishan@example.com');
  assert.ok(user.createdAt instanceof Date);
  assert.equal(user.profileUrl, null);
});

test('allows Google-only accounts and rejects unknown fields', async () => {
  await new User({ email: 'user@example.com' }).validate();
  assert.throws(
    () => new User({ email: 'user@example.com', password: 'plaintext' }),
    /password/,
  );
});
