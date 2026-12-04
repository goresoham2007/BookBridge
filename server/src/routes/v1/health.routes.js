import { Router } from 'express';
import { prisma } from '../../config/prisma.js';
import { env } from '../../config/env.js';

const router = Router();

router.get('/', async (_req, res) => {
  let dbStatus = 'unconfigured';

  if (env.DATABASE_URL && (env.NODE_ENV !== 'test' || process.env.RUN_DB_TESTS === 'true')) {
    let timer;
    try {
      const dbQuery = prisma.$queryRaw`SELECT 1`;
      dbQuery.catch(() => {});
      await Promise.race([
        dbQuery,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('DB timeout')), 1500);
        }),
      ]);
      dbStatus = 'connected';
    } catch {
      dbStatus = 'disconnected';
    } finally {
      clearTimeout(timer);
    }
  }

  res.status(200).json({
    success: true,
    service: 'bookbridge-api',
    version: 'v1',
    status: 'ok',
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

export default router;
