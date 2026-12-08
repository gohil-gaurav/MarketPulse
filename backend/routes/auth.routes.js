import { Router } from 'express';
import { createAuthController } from '../controllers/auth.controller.js';
import { createAuthMiddleware } from '../middleware/auth.middleware.js';
import { createAuthRateLimiter } from '../middleware/rateLimit.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import {
  changePasswordBodySchema,
  loginBodySchema,
  registerBodySchema,
  updateProfileBodySchema,
} from '../validators/auth.validator.js';

export function createAuthRouter({ env, authLimiterOptions, onSessionsRevoked } = {}) {
  const router = Router();
  const authRateLimiter = createAuthRateLimiter(authLimiterOptions);
  const authenticate = createAuthMiddleware({ env });
  const controller = createAuthController({ env, onSessionsRevoked });

  // Pipeline 1: Public Authentication (no staff JWT required)
  router.post(
    '/register',
    authRateLimiter,
    validateRequest({ body: registerBodySchema }),
    controller.register,
  );
  router.post(
    '/login',
    authRateLimiter,
    validateRequest({ body: loginBodySchema }),
    controller.login,
  );

  // Pipeline 3: Protected Staff Session & Self-Service Profile/Password Endpoints
  router.post('/logout', authenticate, controller.logout);
  router.post('/logout-all', authenticate, controller.logoutAll);
  router.get('/me', authenticate, controller.me);
  router.put(
    '/profile',
    authenticate,
    validateRequest({ body: updateProfileBodySchema }),
    controller.updateProfile,
  );
  router.put(
    '/password',
    authenticate,
    validateRequest({ body: changePasswordBodySchema }),
    controller.changePassword,
  );

  return router;
}
