import express from 'express';
import helmet from 'helmet';
import { REQUEST_BODY_LIMIT } from '../config/constants.js';

export function applySecurityMiddleware(app) {
  app.disable('x-powered-by');
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(express.json({ limit: REQUEST_BODY_LIMIT }));
  app.use(express.urlencoded({ extended: false, limit: REQUEST_BODY_LIMIT }));
}
