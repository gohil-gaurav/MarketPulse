import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import {
  DEFAULT_BCRYPT_SALT_ROUNDS,
  DEFAULT_ORGANIZATION_NAME,
  DEFAULT_REMINDER_WINDOW_HOURS,
  EXPECTED_DB_NAMES,
  USER_ROLES,
} from '../config/constants.js';
import { connectDatabase, disconnectDatabase, syncAllModelIndexes } from '../config/db.js';
import { extractMongoDbName, getEnv, loadEnvironmentFile } from '../config/env.js';
import {
  ALL_MODELS,
  SYSTEM_SETTINGS_FILTER,
  User,
  USER_RECORD_FILTER,
} from '../models/index.js';
import { hashPassword, validatePasswordInput } from '../utils/password.js';

export const DEMO_ACCOUNT_SPECS = Object.freeze([
  Object.freeze({
    key: 'admin',
    name: 'Demo Admin',
    email: 'admin@marketpulse.example',
    role: 'Admin',
  }),
  Object.freeze({
    key: 'salesManager',
    name: 'Demo Sales Manager',
    email: 'manager@marketpulse.example',
    role: 'Sales Manager',
  }),
  Object.freeze({
    key: 'marketingManager',
    name: 'Demo Marketing Manager',
    email: 'marketing@marketpulse.example',
    role: 'Marketing Manager',
  }),
  Object.freeze({
    key: 'salesRep',
    name: 'Demo Sales Representative',
    email: 'sales@marketpulse.example',
    role: 'Sales Representative',
    reportsToKey: 'salesManager',
  }),
]);

export function assertDevelopmentDemoSeedingAllowed({ rawEnv = process.env, env } = {}) {
  const activeEnv = env || getEnv();

  if (activeEnv.nodeEnv !== 'development' || activeEnv.isProduction || activeEnv.isTest) {
    throw new Error(
      `Demo user seeding is strictly restricted to NODE_ENV=development (got "${activeEnv.nodeEnv}").`,
    );
  }

  const dbFromUri = extractMongoDbName(activeEnv.mongoUri);
  if (
    activeEnv.expectedDbName !== EXPECTED_DB_NAMES.development ||
    dbFromUri !== EXPECTED_DB_NAMES.development
  ) {
    throw new Error(
      `Demo user seeding is strictly restricted to ${EXPECTED_DB_NAMES.development} (got "${dbFromUri || activeEnv.expectedDbName}").`,
    );
  }

  const enabledFlag = String(rawEnv.ENABLE_DEMO_ACCOUNTS ?? '').trim().toLowerCase();
  if (enabledFlag !== 'true') {
    throw new Error(
      'Demo user seeding is disabled. Set ENABLE_DEMO_ACCOUNTS=true in local backend/.env to run.',
    );
  }

  const demoPassword = rawEnv.DEMO_PASSWORD || '';
  const passwordCheck = validatePasswordInput(demoPassword);
  if (!passwordCheck.valid) {
    throw new Error(`DEMO_PASSWORD invalid or missing: ${passwordCheck.message}`);
  }

  return {
    demoPassword,
    organizationName: rawEnv.ADMIN_SEED_ORG_NAME?.trim() || DEFAULT_ORGANIZATION_NAME,
  };
}

/**
 * Idempotently provisions the four development demo accounts and singleton system_settings.
 * Preserves existing users/settings and rejects collisions with existing non-demo accounts.
 */
export async function seedDemoUsers({
  demoPassword,
  organizationName = DEFAULT_ORGANIZATION_NAME,
  saltRounds = DEFAULT_BCRYPT_SALT_ROUNDS,
} = {}) {
  const passwordCheck = validatePasswordInput(demoPassword);
  if (!passwordCheck.valid) {
    throw new Error(`DEMO_PASSWORD invalid: ${passwordCheck.message}`);
  }

  const resolvedByKey = new Map();
  const accountResults = [];

  for (const spec of DEMO_ACCOUNT_SPECS) {
    if (!USER_ROLES.includes(spec.role)) {
      throw new Error(`Unsupported demo role: ${spec.role}`);
    }

    const normalizedEmail = spec.email.trim().toLowerCase();
    const existing = await User.findOne({
      ...USER_RECORD_FILTER,
      email: normalizedEmail,
    }).lean();

    if (existing) {
      if (existing.role !== spec.role || existing.name !== spec.name) {
        throw new Error(
          `Refusing to overwrite existing non-demo account (${normalizedEmail}, role=${existing.role}).`,
        );
      }
      resolvedByKey.set(spec.key, existing);
      accountResults.push({
        name: existing.name,
        email: existing.email,
        role: existing.role,
        status: 'skipped_existing',
        managerId: existing.managerId ? existing.managerId.toString() : null,
        isActive: Boolean(existing.isActive),
      });
      continue;
    }

    const managerId = spec.reportsToKey
      ? resolvedByKey.get(spec.reportsToKey)?._id ?? null
      : null;

    if (spec.reportsToKey && !managerId) {
      throw new Error(`Unable to resolve managerId for ${spec.email} (${spec.reportsToKey}).`);
    }

    const passwordHash = await hashPassword(demoPassword, saltRounds);
    const created = await User.create({
      recordType: 'user',
      name: spec.name,
      email: normalizedEmail,
      passwordHash,
      role: spec.role,
      phone: '',
      managerId,
      isActive: true,
      sessions: [],
    });

    const createdObj = created.toObject();
    resolvedByKey.set(spec.key, createdObj);
    accountResults.push({
      name: createdObj.name,
      email: createdObj.email,
      role: createdObj.role,
      status: 'created',
      managerId: createdObj.managerId ? createdObj.managerId.toString() : null,
      isActive: Boolean(createdObj.isActive),
    });
  }

  const adminUser = resolvedByKey.get('admin');
  const existingSettings = await User.findOne(SYSTEM_SETTINGS_FILTER).lean();
  const settings = await User.findOneAndUpdate(
    SYSTEM_SETTINGS_FILTER,
    {
      $setOnInsert: {
        recordType: 'system_settings',
        settingsKey: 'global',
        'systemSettings.organizationName': organizationName,
        'systemSettings.reminderWindowHours': DEFAULT_REMINDER_WINDOW_HOURS,
        'systemSettings.adminGuardVersion': 0,
        'systemSettings.updatedBy': adminUser._id,
      },
    },
    { upsert: true, setDefaultsOnInsert: false, returnDocument: 'after' },
  ).lean();

  return {
    accounts: accountResults,
    settingsStatus: existingSettings ? 'skipped_existing' : 'created',
    settingsId: settings._id.toString(),
    organizationName: settings.systemSettings.organizationName,
  };
}

async function runCli() {
  loadEnvironmentFile();
  const env = getEnv();
  const { demoPassword, organizationName } = assertDevelopmentDemoSeedingAllowed({
    rawEnv: process.env,
    env,
  });

  await connectDatabase({
    uri: env.mongoUri,
    expectedDbName: env.expectedDbName,
  });

  try {
    if (mongoose.connection.name !== EXPECTED_DB_NAMES.development) {
      throw new Error(
        `Connected database mismatch: expected ${EXPECTED_DB_NAMES.development}, got ${mongoose.connection.name}.`,
      );
    }

    await syncAllModelIndexes(ALL_MODELS);
    const result = await seedDemoUsers({
      demoPassword,
      organizationName,
      saltRounds: env.bcryptSaltRounds,
    });

    console.log(
      JSON.stringify({
        success: true,
        database: env.expectedDbName,
        settingsStatus: result.settingsStatus,
        organizationName: result.organizationName,
        accounts: result.accounts,
      }),
    );
  } finally {
    await disconnectDatabase();
  }
}

const isMainModule =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMainModule) {
  runCli().catch((err) => {
    console.error(`Demo user seeding failed: ${err.message}`);
    process.exitCode = 1;
  });
}
