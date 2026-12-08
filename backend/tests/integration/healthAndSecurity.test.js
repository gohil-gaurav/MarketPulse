import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';

describe('MP-013 Express Application Security & Foundation', () => {
  it('returns healthy status with db connection state and Helmet headers', async () => {
    const app = createApp({
      env: {
        isProduction: false,
        corsOrigins: ['http://localhost:5173'],
      },
      getDbState: () => 1,
    });

    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.db).toBe('connected');
    expect(res.body.data.timestamp).toBeTruthy();
  });

  it('enforces CORS allowlist and returns safe 404 for unknown routes', async () => {
    const app = createApp({
      env: {
        isProduction: true,
        corsOrigins: ['http://localhost:5173'],
      },
      getDbState: () => 0,
    });

    const allowed = await request(app)
      .get('/health')
      .set('Origin', 'http://localhost:5173');
    expect(allowed.status).toBe(200);
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');

    const denied = await request(app)
      .get('/health')
      .set('Origin', 'https://evil.example.com');
    expect(denied.status).toBe(403);
    expect(denied.body).toEqual({
      success: false,
      error: {
        code: 'CORS_ORIGIN_FORBIDDEN',
        message: 'Origin is not permitted by CORS policy.',
        details: [],
      },
    });

    const missing = await request(app).get('/api/nonexistent');
    expect(missing.status).toBe(404);
    expect(missing.body.success).toBe(false);
    expect(missing.body.error.code).toBe('NOT_FOUND');
    expect(missing.body.error.stack).toBeUndefined();
  });

  it('enforces JSON body size limits and rate limiting', async () => {
    const app = createApp({
      env: {
        isProduction: true,
        corsOrigins: ['http://localhost:5173'],
      },
      apiLimiterOptions: { windowMs: 60_000, max: 2 },
    });

    const oversized = await request(app)
      .post('/api/test-size')
      .send({ data: 'x'.repeat(120 * 1024) });
    expect(oversized.status).toBe(413);
    expect(oversized.body.error.code).toBe('PAYLOAD_TOO_LARGE');

    await request(app).get('/api/limited');
    await request(app).get('/api/limited');
    const rateLimited = await request(app).get('/api/limited');
    expect(rateLimited.status).toBe(429);
    expect(rateLimited.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
  });
});
