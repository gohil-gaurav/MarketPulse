import crypto from 'node:crypto';
import AppError from './AppError.js';

const DEFAULT_VISITOR_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getVisitorSigningKey(secret) {
  if (!secret || typeof secret !== 'string') {
    throw new Error('Visitor token signing secret is required.');
  }
  return crypto.createHmac('sha256', secret).update('marketpulse:visitor-token:v1').digest();
}

function signPayload(encodedPayload, secret) {
  const key = getVisitorSigningKey(secret);
  return crypto.createHmac('sha256', key).update(encodedPayload).digest('base64url');
}

export function issueVisitorToken({
  visitorId,
  secret,
  ttlMs = DEFAULT_VISITOR_TOKEN_TTL_MS,
  now = Date.now(),
}) {
  if (!visitorId || typeof visitorId !== 'string') {
    throw new Error('visitorId is required to issue a visitor token.');
  }
  const iat = Math.floor(now);
  const exp = Math.floor(now + ttlMs);
  const payload = { visitorId, iat, exp };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signPayload(encodedPayload, secret);
  return {
    visitorToken: `${encodedPayload}.${signature}`,
    issuedAt: new Date(iat).toISOString(),
    expiresAt: new Date(exp).toISOString(),
  };
}

export function verifyVisitorToken({ visitorId, visitorToken, secret, now = Date.now() }) {
  if (!visitorId || !visitorToken || typeof visitorToken !== 'string') {
    throw new AppError('Invalid or missing visitor token.', 401, 'INVALID_VISITOR_TOKEN');
  }

  const parts = visitorToken.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new AppError('Invalid visitor token format.', 401, 'INVALID_VISITOR_TOKEN');
  }

  const [encodedPayload, providedSig] = parts;
  const expectedSig = signPayload(encodedPayload, secret);

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');

  if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    throw new AppError('Visitor token signature verification failed.', 401, 'INVALID_VISITOR_TOKEN');
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  } catch {
    throw new AppError('Malformed visitor token payload.', 401, 'INVALID_VISITOR_TOKEN');
  }

  if (!payload || payload.visitorId !== visitorId) {
    throw new AppError('Visitor token does not match visitorId.', 401, 'INVALID_VISITOR_TOKEN');
  }

  if (typeof payload.exp !== 'number' || now >= payload.exp) {
    throw new AppError('Visitor token has expired. Please refresh your demo session.', 401, 'VISITOR_TOKEN_EXPIRED');
  }

  return payload;
}
