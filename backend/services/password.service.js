import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const saltLength = 16;
const derivedKeyLength = 64;

export async function hashPassword(password) {
  if (typeof password !== 'string' || password.length === 0) {
    throw new TypeError('Password must be a non-empty string.');
  }

  const salt = randomBytes(saltLength).toString('hex');
  const derivedKey = await scrypt(password, salt, derivedKeyLength);

  return `scrypt$${salt}$${derivedKey.toString('hex')}`;
}

export async function verifyPassword(password, passwordHash) {
  if (typeof password !== 'string' || typeof passwordHash !== 'string') {
    return false;
  }

  const [algorithm, salt, storedKeyHex, ...extraParts] = passwordHash.split('$');
  if (
    algorithm !== 'scrypt'
    || !/^[a-f0-9]{32}$/i.test(salt)
    || !/^[a-f0-9]{128}$/i.test(storedKeyHex)
    || extraParts.length > 0
  ) {
    return false;
  }

  const storedKey = Buffer.from(storedKeyHex, 'hex');
  const derivedKey = await scrypt(password, salt, derivedKeyLength);
  return timingSafeEqual(derivedKey, storedKey);
}
