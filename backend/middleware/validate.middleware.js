import AppError from '../utils/AppError.js';
import { isValidObjectId } from '../validators/common.validator.js';

function findDisallowedMongoOperatorKey(value, prefix = '') {
  if (value === null || typeof value !== 'object') {
    return null;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      const found = findDisallowedMongoOperatorKey(value[i], `${prefix}[${i}]`);
      if (found) return found;
    }
    return null;
  }
  for (const key of Object.keys(value)) {
    if (key.startsWith('$') || key.includes('.')) {
      return prefix ? `${prefix}.${key}` : key;
    }
    const found = findDisallowedMongoOperatorKey(value[key], prefix ? `${prefix}.${key}` : key);
    if (found) return found;
  }
  return null;
}

function formatZodIssues(issues = []) {
  return issues.map((issue) => ({
    field: issue.path && issue.path.length > 0 ? issue.path.join('.') : 'request',
    message: issue.message,
  }));
}

export function validateRequest({ body: bodySchema, query: querySchema, params: paramsSchema } = {}) {
  return function validateMiddleware(req, _res, next) {
    if (bodySchema) {
      const badKey = findDisallowedMongoOperatorKey(req.body);
      if (badKey) {
        return next(
          new AppError('Invalid request payload key.', 400, 'VALIDATION_ERROR', [
            { field: badKey, message: 'Operator or dotted keys are not allowed.' },
          ]),
        );
      }
      const parsedBody = bodySchema.safeParse(req.body ?? {});
      if (!parsedBody.success) {
        return next(
          new AppError(
            'Request validation failed.',
            400,
            'VALIDATION_ERROR',
            formatZodIssues(parsedBody.error.issues),
          ),
        );
      }
      req.validatedBody = parsedBody.data;
    }

    if (querySchema) {
      const badKey = findDisallowedMongoOperatorKey(req.query);
      if (badKey) {
        return next(
          new AppError('Invalid query parameter key.', 400, 'VALIDATION_ERROR', [
            { field: badKey, message: 'Operator or dotted keys are not allowed.' },
          ]),
        );
      }
      const parsedQuery = querySchema.safeParse(req.query ?? {});
      if (!parsedQuery.success) {
        return next(
          new AppError(
            'Query validation failed.',
            400,
            'VALIDATION_ERROR',
            formatZodIssues(parsedQuery.error.issues),
          ),
        );
      }
      req.validatedQuery = parsedQuery.data;
    }

    if (paramsSchema) {
      const parsedParams = paramsSchema.safeParse(req.params ?? {});
      if (!parsedParams.success) {
        return next(
          new AppError(
            'Route parameter validation failed.',
            400,
            'VALIDATION_ERROR',
            formatZodIssues(parsedParams.error.issues),
          ),
        );
      }
      req.validatedParams = parsedParams.data;
    }

    return next();
  };
}

export function validateObjectIdParam(paramName = 'id') {
  return function objectIdMiddleware(req, _res, next) {
    const value = req.params?.[paramName];
    if (!isValidObjectId(value)) {
      return next(
        new AppError(`Invalid identifier format for parameter "${paramName}".`, 400, 'INVALID_OBJECT_ID', [
          { field: paramName, message: 'Must be a valid 24-character MongoDB ObjectId.' },
        ]),
      );
    }
    return next();
  };
}
