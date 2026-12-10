import bcrypt from 'bcryptjs';
import { Router, type NextFunction, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool';
import { requireAuth, signAuthToken } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import {
  mergeUserSettings,
  type AuthenticatedRequest,
  type PublicUser,
  type UserRecord,
} from '../types/models';

const BCRYPT_ROUNDS = 12;

const registerSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Ingresa un correo electrónico válido.')
    .max(255),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres.')
    .max(128, 'La contraseña no puede superar los 128 caracteres.'),
  displayName: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(80)
    .optional(),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Correo electrónico inválido.'),
  password: z.string().min(1, 'Ingresa tu contraseña.'),
});

const settingsSchema = z.object({
  focusDuration: z.number().int().min(1).max(120).optional(),
  shortBreakDuration: z.number().int().min(1).max(60).optional(),
  longBreakDuration: z.number().int().min(1).max(60).optional(),
  longBreakInterval: z.number().int().min(2).max(10).optional(),
  autoStartBreaks: z.boolean().optional(),
  autoStartFocus: z.boolean().optional(),
  soundEnabled: z.boolean().optional(),
  soundVolume: z.number().min(0).max(1).optional(),
  spotifyAutoSync: z.boolean().optional(),
});

function buildPublicUser(row: UserRecord, spotifyConnected: boolean): PublicUser {
  const fallbackName = row.email.split('@')[0] || 'Usuario';
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name?.trim() || fallbackName,
    settings: mergeUserSettings(row.settings),
    spotifyConnected,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export const authRouter = Router();

authRouter.post('/register', async (req, res: Response, next: NextFunction) => {
  try {
    const parsed = registerSchema.parse(req.body);

    const existing = await pool.query<{ id: string }>(
      'SELECT id FROM users WHERE email = $1',
      [parsed.email]
    );
    if (existing.rows.length > 0) {
      throw new AppError(409, 'Ya existe una cuenta registrada con este correo.', 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(parsed.password, BCRYPT_ROUNDS);
    const displayName = parsed.displayName ?? parsed.email.split('@')[0];

    const inserted = await pool.query<UserRecord>(
      `INSERT INTO users (email, display_name, password_hash)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [parsed.email, displayName, passwordHash]
    );

    const userRow = inserted.rows[0];
    const token = signAuthToken(userRow.id, userRow.email);

    res.status(201).json({
      token,
      user: buildPublicUser(userRow, false),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', async (req, res: Response, next: NextFunction) => {
  try {
    const parsed = loginSchema.parse(req.body);

    const result = await pool.query<UserRecord & { spotify_connected: boolean }>(
      `SELECT u.*, (st.user_id IS NOT NULL) AS spotify_connected
       FROM users u
       LEFT JOIN spotify_tokens st ON st.user_id = u.id
       WHERE u.email = $1`,
      [parsed.email]
    );

    const userRow = result.rows[0];
    if (!userRow) {
      throw new AppError(401, 'Correo o contraseña incorrectos.', 'INVALID_CREDENTIALS');
    }

    const validPassword = await bcrypt.compare(parsed.password, userRow.password_hash);
    if (!validPassword) {
      throw new AppError(401, 'Correo o contraseña incorrectos.', 'INVALID_CREDENTIALS');
    }

    const token = signAuthToken(userRow.id, userRow.email);

    res.json({
      token,
      user: buildPublicUser(userRow, Boolean(userRow.spotify_connected)),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const result = await pool.query<UserRecord & { spotify_connected: boolean }>(
      `SELECT u.*, (st.user_id IS NOT NULL) AS spotify_connected
       FROM users u
       LEFT JOIN spotify_tokens st ON st.user_id = u.id
       WHERE u.id = $1`,
      [userId]
    );

    const userRow = result.rows[0];
    if (!userRow) {
      throw new AppError(404, 'Usuario no encontrado.', 'USER_NOT_FOUND');
    }

    res.json({
      user: buildPublicUser(userRow, Boolean(userRow.spotify_connected)),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.patch(
  '/settings',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const updates = settingsSchema.parse(req.body);

      const currentRes = await pool.query<UserRecord>(
        'SELECT * FROM users WHERE id = $1',
        [userId]
      );
      const current = currentRes.rows[0];
      if (!current) {
        throw new AppError(404, 'Usuario no encontrado.', 'USER_NOT_FOUND');
      }

      const merged = mergeUserSettings({
        ...(current.settings ?? {}),
        ...updates,
      });

      await pool.query(
        'UPDATE users SET settings = $2::jsonb, updated_at = NOW() WHERE id = $1',
        [userId, JSON.stringify(merged)]
      );

      res.json({ settings: merged });
    } catch (err) {
      next(err);
    }
  }
);
