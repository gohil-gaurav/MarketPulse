const SENSITIVE_KEYS = new Set([
  'password',
  'currentPassword',
  'newPassword',
  'passwordHash',
  'token',
  'visitorToken',
  'authorization',
  'cookie',
  'MONGODB_URI',
  'MONGODB_TEST_URI',
  'JWT_SECRET',
  'secret',
]);

const REDACTION_PATTERNS = [
  /mongodb(?:\+srv)?:\/\/[^@\s]+@[^\s]+/gi,
  /Bearer\s+[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/gi,
];

export function redactString(value) {
  if (typeof value !== 'string') return value;
  let result = value;
  for (const pattern of REDACTION_PATTERNS) {
    result = result.replace(pattern, '[REDACTED]');
  }
  return result;
}

export function sanitizeMeta(meta) {
  if (meta == null) return undefined;
  if (typeof meta === 'string') return redactString(meta);
  if (Array.isArray(meta)) return meta.map((item) => sanitizeMeta(item));
  if (typeof meta !== 'object') return meta;

  const cleaned = {};
  for (const [key, val] of Object.entries(meta)) {
    if (SENSITIVE_KEYS.has(key) || /password|secret|token|uri/i.test(key)) {
      cleaned[key] = '[REDACTED]';
    } else if (val instanceof Error) {
      cleaned[key] = {
        name: val.name,
        message: redactString(val.message),
      };
    } else if (typeof val === 'object' && val !== null) {
      cleaned[key] = sanitizeMeta(val);
    } else {
      cleaned[key] = redactString(val);
    }
  }
  return cleaned;
}

function writeLog(level, message, meta) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message: redactString(message),
  };
  if (meta !== undefined) {
    entry.meta = sanitizeMeta(meta);
  }
  const serialized = JSON.stringify(entry);
  if (level === 'error') {
    console.error(serialized);
  } else if (level === 'warn') {
    console.warn(serialized);
  } else {
    console.log(serialized);
  }
}

export const logger = {
  info: (message, meta) => writeLog('info', message, meta),
  warn: (message, meta) => writeLog('warn', message, meta),
  error: (message, meta) => writeLog('error', message, meta),
};
