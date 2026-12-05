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

test('requires a password hash and rejects unknown fields', async () => {
  const missingHash = new User({ email: 'user@example.com' });
  await assert.rejects(missingHash.validate(), { name: 'ValidationError' });

  assert.throws(
    () => new User({ email: 'user@example.com', password: 'plaintext' }),
    /password/,
  );
});
