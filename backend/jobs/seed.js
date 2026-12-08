import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_ORGANIZATION_NAME,
  DEFAULT_REMINDER_WINDOW_HOURS,
} from '../config/constants.js';
import { connectDatabase, disconnectDatabase, syncAllModelIndexes } from '../config/db.js';
import { getEnv } from '../config/env.js';
import {
  ALL_MODELS,
  SYSTEM_SETTINGS_FILTER,
  User,
  USER_RECORD_FILTER,
} from '../models/index.js';
import { hashPassword, validatePasswordInput } from '../utils/password.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function promptLine(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function promptHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    rl.stdoutMuted = true;
    rl._writeToOutput = function writeToOutput(stringToWrite) {
      if (rl.stdoutMuted) {
        if (stringToWrite.includes('\n') || stringToWrite.includes('\r')) {
          rl.output.write(stringToWrite);
        }
      } else {
        rl.output.write(stringToWrite);
      }
    };
    rl.question(question, (answer) => {
      rl.output.write('\n');
      rl.close();
      resolve(answer);
    });
  });
}

export async function resolveBootstrapInputs({ rawEnv = process.env, allowInteractive = true } = {}) {
  let name = rawEnv.ADMIN_SEED_NAME?.trim() || '';
  let email = rawEnv.ADMIN_SEED_EMAIL?.trim().toLowerCase() || '';
  let password = rawEnv.ADMIN_SEED_PASSWORD || '';
  const organizationName =
    rawEnv.ADMIN_SEED_ORG_NAME?.trim() || DEFAULT_ORGANIZATION_NAME;

  const canPrompt = allowInteractive && Boolean(process.stdin.isTTY);
  if ((!name || !email || !password) && canPrompt) {
    if (!name) name = await promptLine('Initial Admin full name: ');
    if (!email) email = (await promptLine('Initial Admin email: ')).toLowerCase();
    if (!password) password = await promptHidden('Initial Admin password (8-72 bytes): ');
  }

  if (!name || name.length < 2 || name.length > 100) {
    throw new Error(
      'ADMIN_SEED_NAME (2-100 chars) is required. Provide ADMIN_SEED_* env vars or run interactively.',
    );
  }
  if (!email || !EMAIL_REGEX.test(email) || email.length > 254) {
    throw new Error('ADMIN_SEED_EMAIL must be a valid email address.');
  }
  const passwordCheck = validatePasswordInput(password);
  if (!passwordCheck.valid) {
    throw new Error(`ADMIN_SEED_PASSWORD invalid: ${passwordCheck.message}`);
  }
  if (organizationName.length < 2 || organizationName.length > 100) {
    throw new Error('ADMIN_SEED_ORG_NAME must be 2-100 characters.');
  }

  return { name, email, password, organizationName };
}

/**
 * Idempotently provisions the initial Admin user and singleton system_settings record.
 * Never hardcodes default credentials and never executes automatically on server startup.
 */
export async function bootstrapAdminAndSettings({
  name,
  email,
  password,
  organizationName = DEFAULT_ORGANIZATION_NAME,
  saltRounds = 10,
} = {}) {
  const normalizedEmail = email.trim().toLowerCase();

  let adminUser = await User.findOne({
    ...USER_RECORD_FILTER,
    email: normalizedEmail,
  }).lean();

  let adminStatus = 'skipped_existing';

  if (adminUser) {
    if (adminUser.role !== 'Admin') {
      throw new Error(
        `Refusing to overwrite existing non-Admin account (${normalizedEmail}, role=${adminUser.role}).`,
      );
    }
  } else {
    const passwordHash = await hashPassword(password, saltRounds);
    const created = await User.create({
      recordType: 'user',
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'Admin',
      phone: '',
      managerId: null,
      isActive: true,
      sessions: [],
    });
    adminUser = created.toObject();
    adminStatus = 'created';
  }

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
    adminStatus,
    adminId: adminUser._id.toString(),
    adminEmail: adminUser.email,
    settingsId: settings._id.toString(),
    organizationName: settings.systemSettings.organizationName,
  };
}

async function runCli() {
  const env = getEnv();
  const inputs = await resolveBootstrapInputs({ rawEnv: process.env, allowInteractive: true });
  await connectDatabase({
    uri: env.mongoUri,
    expectedDbName: env.expectedDbName,
  });

  try {
    await syncAllModelIndexes(ALL_MODELS);
    const result = await bootstrapAdminAndSettings({
      ...inputs,
      saltRounds: env.bcryptSaltRounds,
    });
    console.log(
      JSON.stringify({
        success: true,
        database: env.expectedDbName,
        adminStatus: result.adminStatus,
        adminEmail: result.adminEmail,
        organizationName: result.organizationName,
      }),
    );
  } finally {
    await disconnectDatabase();
  }
}

const isMainModule = process.argv[1] === fileURLToPath(import.meta.url);
if (isMainModule) {
  runCli().catch((err) => {
    console.error(`Admin bootstrap failed: ${err.message}`);
    process.exitCode = 1;
  });
}
