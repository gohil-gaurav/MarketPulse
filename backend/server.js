import http from 'node:http';
import { getEnv } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { startIntentRecoveryJob } from './jobs/intentRecovery.job.js';
import { startReminderJob } from './jobs/reminder.job.js';
import { closeSocketServer, initSocketServer, revokeSocketSessions } from './sockets/index.js';
import { logger } from './utils/logger.js';

let server = null;
let intentRecoveryHandle = null;
let reminderJobHandle = null;
let isShuttingDown = false;

async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  logger.info('Graceful shutdown initiated', { signal });

  try {
    intentRecoveryHandle?.stop();
    reminderJobHandle?.stop();
    await closeSocketServer();
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
    await disconnectDatabase();
    logger.info('Server and database closed cleanly');
    process.exit(0);
  } catch (error) {
    logger.error('Error during graceful shutdown', { error });
    process.exit(1);
  }
}

async function startServer() {
  try {
    const env = getEnv();
    await connectDatabase({
      uri: env.mongoUri,
      expectedDbName: env.expectedDbName,
    });

    const app = createApp({
      env,
      onSessionsRevoked: revokeSocketSessions,
    });
    server = http.createServer(app);
    initSocketServer(server, { env });

    server.listen(env.port, () => {
      logger.info('MarketPulse backend server started', {
        nodeEnv: env.nodeEnv,
        port: env.port,
        database: env.expectedDbName,
      });
      intentRecoveryHandle = startIntentRecoveryJob();
      reminderJobHandle = startReminderJob();
    });

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    logger.error('Failed to start MarketPulse backend server', { error });
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  }
}

startServer();
