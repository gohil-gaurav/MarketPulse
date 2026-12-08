import jwt from 'jsonwebtoken';
import { JWT_ALGORITHM, JWT_EXPIRES_IN_SECONDS } from '../config/constants.js';

export function signAccessToken({ userId, sessionId, role }, secret) {
  if (!secret) {
    throw new Error('JWT signing secret is required.');
  }
  return jwt.sign(
    {
      sub: String(userId),
      sessionId,
      role,
    },
    secret,
    {
      algorithm: JWT_ALGORITHM,
      expiresIn: JWT_EXPIRES_IN_SECONDS,
    },
  );
}

export function verifyAccessToken(token, secret) {
  if (!secret) {
    throw new Error('JWT verification secret is required.');
  }
  return jwt.verify(token, secret, {
    algorithms: [JWT_ALGORITHM],
  });
}
