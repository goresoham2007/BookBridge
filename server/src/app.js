import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import pinoHttp from 'pino-http';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { sanitizeBody } from './middleware/sanitize.js';
import { errorHandler } from './middleware/errorHandler.js';
import healthRoutes from './routes/v1/health.routes.js';
import authRoutes from './routes/v1/auth.routes.js';
import userRoutes from './routes/v1/user.routes.js';
import taxonomyRoutes from './routes/v1/taxonomy.routes.js';
import bookRoutes from './routes/v1/book.routes.js';
import wishlistRoutes from './routes/v1/wishlist.routes.js';
import favoritesRoutes from './routes/v1/favorites.routes.js';
import requestRoutes from './routes/v1/request.routes.js';
import donationRoutes from './routes/v1/donation.routes.js';
import chatRoutes from './routes/v1/chat.routes.js';
import notificationRoutes from './routes/v1/notification.routes.js';
import reportRoutes from './routes/v1/report.routes.js';
import blockRoutes from './routes/v1/block.routes.js';
import adminRoutes from './routes/v1/admin.routes.js';
import wantedRoutes from './routes/v1/wanted.routes.js';
import seoRoutes from './routes/v1/seo.routes.js';
import docsRoutes from './routes/v1/docs.routes.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

const allowedOrigins = env.CLIENT_URL.split(',').map((o) => o.trim()).filter(Boolean);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })
);

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: env.NODE_ENV === 'test' ? 2000 : 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests, please try again later.',
      },
    },
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());
app.use(sanitizeBody);

if (env.NODE_ENV !== 'test') {
  app.use(pinoHttp({ logger }));
}

app.use('/api/v1/health', healthRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/taxonomy', taxonomyRoutes);
app.use('/api/v1/books', bookRoutes);
app.use('/api/v1/wishlist', wishlistRoutes);
app.use('/api/v1/favorites', favoritesRoutes);
app.use('/api/v1/requests', requestRoutes);
app.use('/api/v1/donations', donationRoutes);
app.use('/api/v1/chat', chatRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/blocks', blockRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/wanted', wantedRoutes);
app.use('/api/v1/docs', docsRoutes);
app.use('/', seoRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`,
    },
  });
});

app.use(errorHandler);

export default app;
