import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { getEnv, loadEnvironmentFile, resetEnvCache } from '../config/env.js';

export async function connectTestDatabase() {
  loadEnvironmentFile();
  process.env.NODE_ENV = 'test';
  resetEnvCache();
  const env = getEnv();
  return connectDatabase({
    uri: env.mongoUri,
    expectedDbName: env.expectedDbName,
  });
}

export async function disconnectTestDatabase() {
  await disconnectDatabase();
}
