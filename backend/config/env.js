import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';
import { DEFAULT_BCRYPT_SALT_ROUNDS, EXPECTED_DB_NAMES } from './constants.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');

let dotenvLoaded = false;

export function loadEnvironmentFile() {
  if (dotenvLoaded) return;
  dotenv.config({ path: path.join(backendRoot, '.env'), quiet: true });
  dotenvLoaded = true;
}

const mongoUriSchema = z
  .string()
  .trim()
  .refine(
    (value) => value.startsWith('mongodb://') || value.startsWith('mongodb+srv://'),
    'Must be a valid MongoDB connection URI starting with mongodb:// or mongodb+srv://',
  );

export function extractMongoDbName(uri) {
  if (!uri || typeof uri !== 'string') return '';
  const match = uri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]+)/);
  return match ? match[1].trim() : '';
}

export function parseCorsOrigins(rawOrigins) {
  const origins = rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.length === 0) {
    throw new Error('CORS_ORIGINS must contain at least one valid http(s) origin');
  }

  for (const origin of origins) {
    let parsed;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error(`Invalid CORS origin format: ${origin}`);
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error(`Unsupported CORS origin protocol: ${origin}`);
    }
  }

  return origins;
}

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    MONGODB_URI: mongoUriSchema.optional(),
    MONGODB_TEST_URI: mongoUriSchema.optional(),
    CORS_ORIGINS: z.string().trim().optional(),
    JWT_SECRET: z
      .string()
      .trim()
      .min(32, 'JWT_SECRET must be at least 32 characters long'),
    BCRYPT_SALT_ROUNDS: z.coerce
      .number()
      .int()
      .min(10, 'BCRYPT_SALT_ROUNDS must be between 10 and 12')
      .max(12, 'BCRYPT_SALT_ROUNDS must be between 10 and 12')
      .default(DEFAULT_BCRYPT_SALT_ROUNDS),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'test') {
      if (!data.MONGODB_TEST_URI) {
        ctx.addIssue({
          code: 'custom',
          path: ['MONGODB_TEST_URI'],
          message: 'MONGODB_TEST_URI is required when NODE_ENV is test',
        });
      } else {
        const testDb = extractMongoDbName(data.MONGODB_TEST_URI);
        if (testDb !== EXPECTED_DB_NAMES.test) {
          ctx.addIssue({
            code: 'custom',
            path: ['MONGODB_TEST_URI'],
            message: `Test database must be isolated to ${EXPECTED_DB_NAMES.test} (got "${testDb || 'none'}")`,
          });
        }
      }
      return;
    }

    if (!data.MONGODB_URI) {
      ctx.addIssue({
        code: 'custom',
        path: ['MONGODB_URI'],
        message: 'MONGODB_URI is required outside test mode',
      });
    } else {
      const dbName = extractMongoDbName(data.MONGODB_URI);
      const expected = EXPECTED_DB_NAMES[data.NODE_ENV];
      if (dbName !== expected) {
        ctx.addIssue({
          code: 'custom',
          path: ['MONGODB_URI'],
          message: `${data.NODE_ENV} database must be ${expected} (got "${dbName || 'none'}")`,
        });
      }
    }

    if (data.NODE_ENV === 'production' && !data.CORS_ORIGINS) {
      ctx.addIssue({
        code: 'custom',
        path: ['CORS_ORIGINS'],
        message: 'CORS_ORIGINS is required in production',
      });
    }
  });

export function validateEnv(rawEnv = process.env) {
  const parsed = envSchema.safeParse({
    NODE_ENV: rawEnv.NODE_ENV || undefined,
    PORT: rawEnv.PORT || undefined,
    MONGODB_URI: rawEnv.MONGODB_URI || undefined,
    MONGODB_TEST_URI: rawEnv.MONGODB_TEST_URI || undefined,
    CORS_ORIGINS: rawEnv.CORS_ORIGINS || undefined,
    JWT_SECRET: rawEnv.JWT_SECRET || undefined,
    BCRYPT_SALT_ROUNDS: rawEnv.BCRYPT_SALT_ROUNDS || undefined,
  });

  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Environment validation failed -> ${details.join('; ')}`);
  }

  const data = parsed.data;
  const corsRaw = data.CORS_ORIGINS || 'http://localhost:5173,http://localhost:5174';
  const corsOrigins = parseCorsOrigins(corsRaw);
  const activeMongoUri = data.NODE_ENV === 'test' ? data.MONGODB_TEST_URI : data.MONGODB_URI;
  const expectedDbName = EXPECTED_DB_NAMES[data.NODE_ENV];

  return Object.freeze({
    nodeEnv: data.NODE_ENV,
    isProduction: data.NODE_ENV === 'production',
    isTest: data.NODE_ENV === 'test',
    port: data.PORT,
    mongoUri: activeMongoUri,
    mongoTestUri: data.MONGODB_TEST_URI || null,
    expectedDbName,
    corsOrigins,
    jwtSecret: data.JWT_SECRET,
    bcryptSaltRounds: data.BCRYPT_SALT_ROUNDS,
  });
}

let cachedEnv = null;

export function getEnv() {
  loadEnvironmentFile();
  if (!cachedEnv) {
    cachedEnv = validateEnv(process.env);
  }
  return cachedEnv;
}

export function resetEnvCache() {
  cachedEnv = null;
}
