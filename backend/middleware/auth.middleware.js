import { getEnv } from '../config/env.js';
import { User, USER_RECORD_FILTER } from '../models/index.js';
import AppError from '../utils/AppError.js';
import { verifyAccessToken } from '../utils/jwt.js';
import { isValidObjectId } from '../validators/common.validator.js';

function extractBearerToken(authorizationHeader) {
  if (typeof authorizationHeader !== 'string') return null;
  const parts = authorizationHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
    return null;
  }
  return parts[1];
}

export function createAuthMiddleware({ env } = {}) {
  return async function authenticate(req, _res, next) {
    try {
      const token = extractBearerToken(req.headers?.authorization);
      if (!token) {
        return next(new AppError('Authentication required.', 401, 'UNAUTHENTICATED'));
      }

      const jwtSecret = env?.jwtSecret || getEnv().jwtSecret;
      let decoded;
      try {
        decoded = verifyAccessToken(token, jwtSecret);
      } catch (err) {
        if (err?.name === 'TokenExpiredError') {
          return next(new AppError('Session token has expired.', 401, 'TOKEN_EXPIRED'));
        }
        return next(new AppError('Invalid authentication token.', 401, 'UNAUTHENTICATED'));
      }

      if (!decoded || !isValidObjectId(decoded.sub) || typeof decoded.sessionId !== 'string') {
        return next(new AppError('Invalid authentication token payload.', 401, 'UNAUTHENTICATED'));
      }

      const user = await User.findOne({
        _id: decoded.sub,
        ...USER_RECORD_FILTER,
      })
        .select('+sessions')
        .lean();

      if (!user) {
        return next(new AppError('Authentication account no longer exists.', 401, 'UNAUTHENTICATED'));
      }

      if (!user.isActive) {
        return next(new AppError('User account is inactive.', 401, 'ACCOUNT_INACTIVE'));
      }

      const now = new Date();
      const sessions = Array.isArray(user.sessions) ? user.sessions : [];
      const matchingSession = sessions.find((s) => s.sessionId === decoded.sessionId);

      if (!matchingSession) {
        return next(new AppError('Session has been revoked.', 401, 'SESSION_REVOKED'));
      }

      const hasExpiredSessions = sessions.some((s) => new Date(s.expiresAt) <= now);
      if (hasExpiredSessions) {
        await User.updateOne(
          { _id: user._id, ...USER_RECORD_FILTER },
          { $pull: { sessions: { expiresAt: { $lte: now } } } },
        );
      }

      if (new Date(matchingSession.expiresAt) <= now) {
        return next(new AppError('Session has expired.', 401, 'TOKEN_EXPIRED'));
      }

      // Never trust stale JWT role claims; bind current database state onto req.user
      req.user = {
        _id: user._id,
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        phone: user.phone ?? '',
        role: user.role,
        managerId: user.managerId ? user.managerId.toString() : null,
        isActive: true,
        sessionId: decoded.sessionId,
      };

      return next();
    } catch (err) {
      return next(err);
    }
  };
}
