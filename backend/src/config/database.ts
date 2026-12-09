import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from './logger.js';

const READY_STATE_LABELS: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export interface DependencyStatus {
  configured: boolean;
  status: string;
  readyState?: number;
}

/**
 * Connects to MongoDB if MONGO_URI is configured.
 * During Phase 1 standalone mode, an empty MONGO_URI is permitted and logged clearly.
 */
export async function connectDatabase(mongoUri: string = env.MONGO_URI): Promise<DependencyStatus> {
  if (!mongoUri) {
    logger.info('MONGO_URI not set; running in standalone mode without MongoDB');
    return { configured: false, status: 'not_configured', readyState: 0 };
  }

  mongoose.connection.on('error', (err) => {
    logger.error({ err }, 'MongoDB runtime connection error');
  });

  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected');
  });

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 5000,
    maxPoolSize: 20,
  });

  logger.info('MongoDB connected');
  return getDatabaseStatus(mongoUri);
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info('MongoDB connection closed');
  }
}

export function getDatabaseStatus(mongoUri: string = env.MONGO_URI): DependencyStatus {
  if (!mongoUri) {
    return { configured: false, status: 'not_configured', readyState: 0 };
  }

  const readyState = mongoose.connection.readyState;
  return {
    configured: true,
    status: READY_STATE_LABELS[readyState] ?? 'unknown',
    readyState,
  };
}
