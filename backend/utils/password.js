import bcrypt from 'bcrypt';
import {
  BCRYPT_MAX_PASSWORD_BYTES,
  BCRYPT_MIN_PASSWORD_LENGTH,
  DEFAULT_BCRYPT_SALT_ROUNDS,
} from '../config/constants.js';

/**
 * Validates raw password input against minimum length, non-whitespace,
 * and bcrypt's 72-byte UTF-8 input limit without silently truncating bytes.
 */
export function validatePasswordInput(password) {
  if (typeof password !== 'string') {
    return { valid: false, message: 'Password must be a string.' };
  }
  if (password.length < BCRYPT_MIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      message: `Password must be at least ${BCRYPT_MIN_PASSWORD_LENGTH} characters long.`,
    };
  }
  if (password.trim().length === 0) {
    return { valid: false, message: 'Password cannot consist only of whitespace.' };
  }
  if (Buffer.byteLength(password, 'utf8') > BCRYPT_MAX_PASSWORD_BYTES) {
    return {
      valid: false,
      message: `Password must not exceed ${BCRYPT_MAX_PASSWORD_BYTES} UTF-8 bytes.`,
    };
  }
  return { valid: true };
}

export async function hashPassword(password, saltRounds = DEFAULT_BCRYPT_SALT_ROUNDS) {
  const check = validatePasswordInput(password);
  if (!check.valid) {
    throw new Error(check.message);
  }
  return bcrypt.hash(password, saltRounds);
}

export async function verifyPassword(plainPassword, passwordHash) {
  if (typeof plainPassword !== 'string' || typeof passwordHash !== 'string' || !passwordHash) {
    return false;
  }
  // Reject passwords exceeding bcrypt's 72-byte limit rather than silently matching truncated prefixes
  if (Buffer.byteLength(plainPassword, 'utf8') > BCRYPT_MAX_PASSWORD_BYTES) {
    return false;
  }
  return bcrypt.compare(plainPassword, passwordHash);
}

// Pre-computed dummy bcrypt hash used to equalize timing when login email does not exist
export const DUMMY_BCRYPT_HASH =
  '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';
