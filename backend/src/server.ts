import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { connectRedis, disconnectRedis } from './config/redis.js';

async function bootstrap() {
  await connectDatabase(env.MONGO_URI);
  await connectRedis(env.REDIS_URL);

  const app = createApp({ config: env });
  const server = app.listen(env.PORT, () => {
    logger.info(
      {
        port: env.PORT,
        env: env.NODE_ENV,
        apiBase: `/api/${env.API_VERSION}`,
        docsUrl: '/api/docs',
      },
      `${env.APP_NAME} backend listening`
    );
  });

  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'Graceful shutdown initiated');

    const closeDeps = async (exitCode = 0) => {
      try {
        await Promise.allSettled([disconnectDatabase(), disconnectRedis()]);
        logger.info('Shutdown complete');
        process.exit(exitCode);
      } catch (err) {
        logger.error({ err }, 'Error during dependency teardown');
        process.exit(1);
      }
    };

    if (!server.listening) {
      await closeDeps(1);
      return;
    }

    server.close(async (closeErr) => {
      if (closeErr) {
        logger.error({ err: closeErr }, 'Error while closing HTTP server');
      }
      await closeDeps(closeErr ? 1 : 0);
    });

    setTimeout(() => {
      logger.error('Graceful shutdown timed out; forcing exit');
      process.exit(1);
    }, 10000).unref();
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    logger.error({ err: reason }, 'Unhandled promise rejection');
    void shutdown('unhandledRejection');
  });
  process.on('uncaughtException', (err) => {
    logger.fatal({ err }, 'Uncaught exception');
    void shutdown('uncaughtException');
  });
}

bootstrap().catch((err) => {
  logger.fatal({ err }, 'Fatal startup failure');
  process.exit(1);
});
