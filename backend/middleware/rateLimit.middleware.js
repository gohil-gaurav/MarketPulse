import rateLimit from 'express-rate-limit';

function createRateLimitHandler(message) {
  return (req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message,
        details: [],
      },
    });
  };
}

export function createApiRateLimiter(options = {}) {
  return rateLimit({
    windowMs: options.windowMs ?? 15 * 60 * 1000,
    max: options.max ?? 300,
    standardHeaders: true,
    legacyHeaders: false,
    handler: createRateLimitHandler('Too many API requests. Please try again later.'),
    skip: options.skip,
  });
}

export function createAuthRateLimiter(options = {}) {
  return rateLimit({
    windowMs: options.windowMs ?? 15 * 60 * 1000,
    max: options.max ?? 15,
    standardHeaders: true,
    legacyHeaders: false,
    handler: createRateLimitHandler('Too many authentication attempts. Please try again later.'),
    skip: options.skip,
  });
}

export function createPublicTrackingRateLimiter(options = {}) {
  return rateLimit({
    windowMs: options.windowMs ?? 60 * 1000,
    max: options.max ?? 120,
    standardHeaders: true,
    legacyHeaders: false,
    handler: createRateLimitHandler('Too many activity tracking requests. Please slow down.'),
    skip: options.skip,
  });
}
