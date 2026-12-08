import { Router } from 'express';
import mongoose from 'mongoose';
import { sendSuccess } from '../utils/response.js';

export function createHealthRouter({ getDbState } = {}) {
  const router = Router();

  router.get('/', (req, res) => {
    const readyState =
      typeof getDbState === 'function' ? getDbState() : mongoose.connection.readyState;

    return sendSuccess(res, {
      status: 'ok',
      db: readyState === 1 ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
