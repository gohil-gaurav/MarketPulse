import { Server } from 'socket.io';
import { getEnv } from '../config/env.js';
import { User, USER_RECORD_FILTER } from '../models/index.js';
import { verifyAccessToken } from '../utils/jwt.js';
import { logger } from '../utils/logger.js';

let ioInstance = null;
const MAX_TIMEOUT_MS = 2_147_483_647;

function extractToken(socket) {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.trim()) {
    return authToken.replace(/^Bearer\s+/i, '').trim();
  }
  const header = socket.handshake.headers?.authorization;
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

export function initSocketServer(httpServer, { env = getEnv() } = {}) {
  if (ioInstance) {
    return ioInstance;
  }

  const allowedOrigins = env?.corsOrigins || ['http://localhost:5173', 'http://localhost:5174'];

  const io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('CORS_ORIGIN_FORBIDDEN'));
      },
      credentials: true,
      methods: ['GET', 'POST'],
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = extractToken(socket);
      if (!token) {
        return next(new Error('UNAUTHORIZED'));
      }

      const payload = verifyAccessToken(token, env.jwtSecret);
      if (!payload?.sub || !payload?.sessionId) {
        return next(new Error('UNAUTHORIZED'));
      }

      const user = await User.findOne({
        _id: payload.sub,
        ...USER_RECORD_FILTER,
      })
        .select('_id role managerId isActive sessions')
        .lean();

      if (!user || !user.isActive) {
        return next(new Error('UNAUTHORIZED'));
      }

      const now = Date.now();
      const activeSession = (user.sessions || []).find(
        (s) => s.sessionId === payload.sessionId && new Date(s.expiresAt).getTime() > now,
      );

      if (!activeSession) {
        return next(new Error('UNAUTHORIZED'));
      }

      socket.data.auth = {
        userId: user._id.toString(),
        sessionId: payload.sessionId,
        role: user.role,
        sessionExpiresAt: new Date(activeSession.expiresAt),
      };

      return next();
    } catch {
      return next(new Error('UNAUTHORIZED'));
    }
  });

  io.on('connection', (socket) => {
    const { userId, sessionId, sessionExpiresAt } = socket.data.auth;
    const userRoom = `user:${userId}`;
    const sessionRoom = `session:${sessionId}`;

    // Server-derived rooms only; client-supplied room join requests are ignored
    socket.join(userRoom);
    socket.join(sessionRoom);

    // Explicit session expiry enforcement while connected (SAFE-04)
    const remainingMs = Math.max(0, sessionExpiresAt.getTime() - Date.now());
    const expiryTimer = setTimeout(() => {
      socket.emit('auth:expired', { code: 'SESSION_EXPIRED' });
      socket.disconnect(true);
    }, Math.min(remainingMs, MAX_TIMEOUT_MS));

    if (typeof expiryTimer.unref === 'function') {
      expiryTimer.unref();
    }

    socket.on('disconnect', () => {
      clearTimeout(expiryTimer);
    });
  });

  ioInstance = io;
  return io;
}

export function getSocketServer() {
  return ioInstance;
}

export function revokeSocketSessions({ scope, userId, sessionId } = {}) {
  if (!ioInstance) return;
  try {
    if (scope === 'session' && sessionId) {
      ioInstance.in(`session:${sessionId}`).disconnectSockets(true);
    } else if (scope === 'user' && userId) {
      ioInstance.in(`user:${userId}`).disconnectSockets(true);
    }
  } catch (error) {
    logger.warn('Failed to evict revoked socket sessions', { scope, userId, error });
  }
}

export async function closeSocketServer() {
  if (!ioInstance) return;
  const current = ioInstance;
  ioInstance = null;
  await new Promise((resolve) => {
    current.close(() => resolve());
  });
}
