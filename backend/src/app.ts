import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env';
import { pool } from './db/pool';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './routes/auth.routes';
import { sessionsRouter } from './routes/sessions.routes';
import { spotifyRouter } from './routes/spotify.routes';
import { tasksRouter } from './routes/tasks.routes';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        const normalized = origin.replace(/\/+$/, '');
        if (env.corsOrigins.includes('*') || env.corsOrigins.includes(normalized)) {
          callback(null, true);
          return;
        }
        callback(new Error(`Origen no permitido por CORS: ${origin}`));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '100kb' }));

  const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Demasiados intentos de autenticación. Intenta nuevamente en unos minutos.',
      code: 'RATE_LIMITED',
    },
  });

  app.get('/api/health', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({
        status: 'ok',
        service: 'adip-backend',
        database: 'connected',
        timestamp: new Date().toISOString(),
      });
    } catch {
      res.status(503).json({
        status: 'degraded',
        service: 'adip-backend',
        database: 'disconnected',
      });
    }
  });

  app.use('/api/auth', authRateLimiter, authRouter);
  app.use('/api/tasks', tasksRouter);
  app.use('/api/sessions', sessionsRouter);
  app.use('/api/spotify', spotifyRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({
      error: 'Endpoint no encontrado.',
      code: 'NOT_FOUND',
    });
  });

  app.use(errorHandler);

  return app;
}
