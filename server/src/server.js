import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import app from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { prisma } from './config/prisma.js';
import { startExpiryCron } from './jobs/expiry.job.js';
import { registerSocketNamespaces } from './sockets/index.js';

const httpServer = http.createServer(app);

const allowedOrigins = env.CLIENT_URL.split(',').map((o) => o.trim()).filter(Boolean);

const io = new SocketIOServer(httpServer, {
  cors: {
    origin: allowedOrigins,
    credentials: true,
  },
});

registerSocketNamespaces(io);
app.set('io', io);

const stopExpiryCron = env.NODE_ENV !== 'test' ? startExpiryCron() : () => {};

httpServer.listen(env.PORT, () => {
  logger.info(`BookBridge API listening on port ${env.PORT} (${env.NODE_ENV})`);
});

async function shutdown(signal) {
  logger.info({ signal }, 'Graceful shutdown initiated');
  stopExpiryCron();
  io.close();
  httpServer.close(async () => {
    try {
      await prisma.$disconnect();
      logger.info('Database connection closed');
      process.exit(0);
    } catch (err) {
      logger.error({ err }, 'Error closing database connection');
      process.exit(1);
    }
  });

  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
