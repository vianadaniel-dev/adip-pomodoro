import { Router, type NextFunction, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool';
import { requireAuth } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import {
  toPublicTask,
  type AuthenticatedRequest,
  type TaskRecord,
} from '../types/models';

const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'El título es obligatorio.').max(160),
  estimatedPomodoros: z.number().int().min(1).max(20).default(1),
});

const updateTaskSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  estimatedPomodoros: z.number().int().min(1).max(20).optional(),
  completedPomodoros: z.number().int().min(0).max(500).optional(),
  completed: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const tasksRouter = Router();

tasksRouter.use(requireAuth);

tasksRouter.get('/', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const result = await pool.query<TaskRecord>(
      `SELECT * FROM tasks
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );

    res.json({
      tasks: result.rows.map(toPublicTask),
    });
  } catch (err) {
    next(err);
  }
});

tasksRouter.post('/', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const parsed = createTaskSchema.parse(req.body);

    const activeCheck = await pool.query<{ id: string }>(
      'SELECT id FROM tasks WHERE user_id = $1 AND is_active = TRUE LIMIT 1',
      [userId]
    );
    const shouldBeActive = activeCheck.rows.length === 0;

    const inserted = await pool.query<TaskRecord>(
      `INSERT INTO tasks (user_id, title, estimated_pomodoros, is_active)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [userId, parsed.title, parsed.estimatedPomodoros, shouldBeActive]
    );

    res.status(201).json({
      task: toPublicTask(inserted.rows[0]),
    });
  } catch (err) {
    next(err);
  }
});

tasksRouter.delete(
  '/completed',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const deleted = await pool.query<{ id: string }>(
        'DELETE FROM tasks WHERE user_id = $1 AND completed = TRUE RETURNING id',
        [userId]
      );

      res.json({ deletedCount: deleted.rowCount ?? 0 });
    } catch (err) {
      next(err);
    }
  }
);

tasksRouter.patch(
  '/:id',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const client = await pool.connect();
    try {
      const userId = req.user!.id;
      const taskId = req.params.id;
      const parsed = updateTaskSchema.parse(req.body);

      await client.query('BEGIN');

      const existing = await client.query<TaskRecord>(
        'SELECT * FROM tasks WHERE id = $1 AND user_id = $2 FOR UPDATE',
        [taskId, userId]
      );

      if (existing.rows.length === 0) {
        await client.query('ROLLBACK');
        throw new AppError(404, 'Tarea no encontrada.', 'TASK_NOT_FOUND');
      }

      if (parsed.isActive === true) {
        await client.query(
          'UPDATE tasks SET is_active = FALSE WHERE user_id = $1 AND id <> $2',
          [userId, taskId]
        );
      }

      const current = existing.rows[0];
      const updated = await client.query<TaskRecord>(
        `UPDATE tasks
         SET title = $3,
             estimated_pomodoros = $4,
             completed_pomodoros = $5,
             completed = $6,
             is_active = $7,
             updated_at = NOW()
         WHERE id = $1 AND user_id = $2
         RETURNING *`,
        [
          taskId,
          userId,
          parsed.title ?? current.title,
          parsed.estimatedPomodoros ?? current.estimated_pomodoros,
          parsed.completedPomodoros ?? current.completed_pomodoros,
          parsed.completed ?? current.completed,
          parsed.isActive ?? current.is_active,
        ]
      );

      await client.query('COMMIT');
      res.json({ task: toPublicTask(updated.rows[0]) });
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      next(err);
    } finally {
      client.release();
    }
  }
);

tasksRouter.delete(
  '/:id',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const taskId = req.params.id;

      const deleted = await pool.query<{ id: string }>(
        'DELETE FROM tasks WHERE id = $1 AND user_id = $2 RETURNING id',
        [taskId, userId]
      );

      if (deleted.rows.length === 0) {
        throw new AppError(404, 'Tarea no encontrada.', 'TASK_NOT_FOUND');
      }

      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }
);
