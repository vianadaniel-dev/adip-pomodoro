import { Router, type NextFunction, type Response } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool';
import { requireAuth } from '../middleware/auth';
import {
  toPublicTask,
  type AuthenticatedRequest,
  type PomodoroSessionRecord,
  type TaskRecord,
} from '../types/models';

const createSessionSchema = z.object({
  mode: z.enum(['focus', 'shortBreak', 'longBreak']),
  durationMinutes: z.number().int().min(1).max(180),
  taskId: z.string().uuid().nullable().optional(),
  tzOffsetMinutes: z.number().int().min(-840).max(840).optional(),
});

function getLocalDayWindowUtc(tzOffsetMinutes: number): {
  dateKey: string;
  startUtc: Date;
  endUtc: Date;
} {
  // tzOffsetMinutes matches JS Date.prototype.getTimezoneOffset() (UTC - local)
  const nowUtcMs = Date.now();
  const localNowMs = nowUtcMs - tzOffsetMinutes * 60_000;
  const localNow = new Date(localNowMs);

  const year = localNow.getUTCFullYear();
  const month = localNow.getUTCMonth();
  const day = localNow.getUTCDate();

  const localStartMs = Date.UTC(year, month, day, 0, 0, 0, 0);
  const startUtc = new Date(localStartMs + tzOffsetMinutes * 60_000);
  const endUtc = new Date(startUtc.getTime() + 24 * 60 * 60 * 1000);

  const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { dateKey, startUtc, endUtc };
}

async function queryTodayStats(userId: string, tzOffsetMinutes: number) {
  const { dateKey, startUtc, endUtc } = getLocalDayWindowUtc(tzOffsetMinutes);

  const statsRes = await pool.query<{
    completed_pomodoros: string;
    total_focus_minutes: string;
  }>(
    `SELECT
       COUNT(*)::text AS completed_pomodoros,
       COALESCE(SUM(duration_minutes), 0)::text AS total_focus_minutes
     FROM pomodoro_sessions
     WHERE user_id = $1
       AND mode = 'focus'
       AND completed_at >= $2
       AND completed_at < $3`,
    [userId, startUtc, endUtc]
  );

  const row = statsRes.rows[0];
  return {
    date: dateKey,
    completedPomodoros: Number(row?.completed_pomodoros ?? 0),
    totalFocusMinutes: Number(row?.total_focus_minutes ?? 0),
  };
}

export const sessionsRouter = Router();

sessionsRouter.use(requireAuth);

sessionsRouter.get(
  '/stats/today',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const rawOffset = Number(req.query.tzOffsetMinutes ?? 0);
      const tzOffsetMinutes = Number.isFinite(rawOffset)
        ? Math.max(-840, Math.min(840, Math.round(rawOffset)))
        : 0;

      const stats = await queryTodayStats(userId, tzOffsetMinutes);
      res.json({ stats });
    } catch (err) {
      next(err);
    }
  }
);

sessionsRouter.get(
  '/recent',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const result = await pool.query<PomodoroSessionRecord>(
        `SELECT * FROM pomodoro_sessions
         WHERE user_id = $1
         ORDER BY completed_at DESC
         LIMIT 20`,
        [userId]
      );

      res.json({
        sessions: result.rows.map((row) => ({
          id: row.id,
          taskId: row.task_id,
          mode: row.mode,
          durationMinutes: row.duration_minutes,
          completedAt: new Date(row.completed_at).toISOString(),
        })),
      });
    } catch (err) {
      next(err);
    }
  }
);

sessionsRouter.post(
  '/',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const client = await pool.connect();
    try {
      const userId = req.user!.id;
      const parsed = createSessionSchema.parse(req.body);
      const tzOffsetMinutes = parsed.tzOffsetMinutes ?? 0;

      await client.query('BEGIN');

      let validTaskId: string | null = null;
      let updatedTaskRow: TaskRecord | null = null;

      if (parsed.taskId) {
        const taskCheck = await client.query<TaskRecord>(
          'SELECT * FROM tasks WHERE id = $1 AND user_id = $2',
          [parsed.taskId, userId]
        );
        if (taskCheck.rows.length > 0) {
          validTaskId = taskCheck.rows[0].id;
        }
      }

      const sessionRes = await client.query<PomodoroSessionRecord>(
        `INSERT INTO pomodoro_sessions (user_id, task_id, mode, duration_minutes)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [userId, validTaskId, parsed.mode, parsed.durationMinutes]
      );

      if (parsed.mode === 'focus' && validTaskId) {
        const taskUpdate = await client.query<TaskRecord>(
          `UPDATE tasks
           SET completed_pomodoros = completed_pomodoros + 1,
               updated_at = NOW()
           WHERE id = $1 AND user_id = $2
           RETURNING *`,
          [validTaskId, userId]
        );
        updatedTaskRow = taskUpdate.rows[0] ?? null;
      }

      await client.query('COMMIT');

      const stats = await queryTodayStats(userId, tzOffsetMinutes);

      res.status(201).json({
        session: {
          id: sessionRes.rows[0].id,
          taskId: sessionRes.rows[0].task_id,
          mode: sessionRes.rows[0].mode,
          durationMinutes: sessionRes.rows[0].duration_minutes,
          completedAt: new Date(sessionRes.rows[0].completed_at).toISOString(),
        },
        stats,
        updatedTask: updatedTaskRow ? toPublicTask(updatedTaskRow) : null,
      });
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      next(err);
    } finally {
      client.release();
    }
  }
);
