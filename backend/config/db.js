import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';

let listenersAttached = false;

function attachConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB connection disconnected');
  });

  mongoose.connection.on('error', (error) => {
    logger.error('MongoDB connection error', { error });
  });
}

export async function connectDatabase({ uri, expectedDbName, serverSelectionTimeoutMS = 10000 } = {}) {
  if (!uri) {
    throw new Error('MongoDB connection URI is required.');
  }

  mongoose.set('strictQuery', true);
  attachConnectionListeners();

  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS });
      lastError = null;
      break;
    } catch (error) {
      lastError = error;
      if (attempt < 3) {
        logger.warn('Retrying MongoDB Atlas connection after transient handshake error', {
          attempt,
        });
        await mongoose.disconnect().catch(() => {});
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }
  }
  if (lastError) {
    logger.error('Failed to connect to MongoDB Atlas', { error: lastError });
    throw lastError;
  }

  const connectedDbName = mongoose.connection.name;
  if (expectedDbName && connectedDbName !== expectedDbName) {
    await mongoose.disconnect().catch(() => {});
    throw new Error(
      `Database isolation mismatch: expected "${expectedDbName}", connected to "${connectedDbName}".`,
    );
  }

  logger.info('Connected to MongoDB Atlas', {
    database: connectedDbName,
    readyState: mongoose.connection.readyState,
  });

  return mongoose.connection;
}

export async function pingDatabase() {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    throw new Error('Cannot ping MongoDB when connection is not open.');
  }
  const result = await mongoose.connection.db.admin().ping();
  return result;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export async function syncAllModelIndexes(models = []) {
  const results = [];
  for (const Model of models) {
    await Model.createIndexes();
    const indexes = await Model.collection.indexes();
    results.push({
      modelName: Model.modelName,
      collectionName: Model.collection.collectionName,
      indexCount: indexes.length,
      indexNames: indexes.map((idx) => idx.name),
    });
  }
  return results;
}
