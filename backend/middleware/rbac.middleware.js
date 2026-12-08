import AppError from '../utils/AppError.js';

/**
 * Deny-by-default role enforcement middleware.
 * Relies exclusively on req.user.role loaded from MongoDB by auth.middleware.js.
 */
export function requireRoles(...allowedRoles) {
  const allowedSet = new Set(allowedRoles);
  return function rbacRoleMiddleware(req, _res, next) {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHENTICATED'));
    }
    if (!allowedSet.has(req.user.role)) {
      return next(
        new AppError(
          'You do not have permission to perform this action.',
          403,
          'FORBIDDEN_ROLE',
        ),
      );
    }
    return next();
  };
}

export const requireAdmin = requireRoles('Admin');

/**
 * Reusable resource-level authorization middleware foundation for Phase 06+ modules.
 */
export function requireResourceAccess(authorizeFn) {
  return async function resourceAccessMiddleware(req, _res, next) {
    try {
      if (!req.user) {
        return next(new AppError('Authentication required.', 401, 'UNAUTHENTICATED'));
      }
      const allowed = await authorizeFn(req);
      if (!allowed) {
        return next(
          new AppError(
            'You do not have permission to access this resource.',
            403,
            'FORBIDDEN_SCOPE',
          ),
        );
      }
      return next();
    } catch (err) {
      return next(err);
    }
  };
}
