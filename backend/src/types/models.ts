import type { Request } from 'express';

export type PomodoroMode = 'focus' | 'shortBreak' | 'longBreak';

export interface UserSettings {
  focusDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
  longBreakInterval: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  soundEnabled: boolean;
  soundVolume: number;
  spotifyAutoSync: boolean;
}

export const DEFAULT_USER_SETTINGS: UserSettings = {
  focusDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  longBreakInterval: 4,
  autoStartBreaks: false,
  autoStartFocus: false,
  soundEnabled: true,
  soundVolume: 0.65,
  spotifyAutoSync: true,
};

export interface UserRecord {
  id: string;
  email: string;
  display_name: string | null;
  password_hash: string;
  settings: Partial<UserSettings> | null;
  created_at: Date;
  updated_at: Date;
}

export interface PublicUser {
  id: string;
  email: string;
  displayName: string;
  settings: UserSettings;
  spotifyConnected: boolean;
  createdAt: string;
}

export interface TaskRecord {
  id: string;
  user_id: string;
  title: string;
  estimated_pomodoros: number;
  completed_pomodoros: number;
  completed: boolean;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface PublicTask {
  id: string;
  title: string;
  estimatedPomodoros: number;
  completedPomodoros: number;
  completed: boolean;
  isActive: boolean;
  createdAt: number;
}

export interface PomodoroSessionRecord {
  id: string;
  user_id: string;
  task_id: string | null;
  mode: PomodoroMode;
  duration_minutes: number;
  completed_at: Date;
}

export interface SpotifyTokenRecord {
  user_id: string;
  access_token: string;
  refresh_token: string;
  token_type: string;
  scope: string;
  expires_at: Date;
  spotify_user_id: string | null;
  spotify_display_name: string | null;
  spotify_product: string | null;
  updated_at: Date;
}

export interface AuthJwtPayload {
  sub: string;
  email: string;
}

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
  };
}

export function mergeUserSettings(raw: Partial<UserSettings> | null | undefined): UserSettings {
  return {
    ...DEFAULT_USER_SETTINGS,
    ...(raw ?? {}),
  };
}

export function toPublicTask(row: TaskRecord): PublicTask {
  return {
    id: row.id,
    title: row.title,
    estimatedPomodoros: row.estimated_pomodoros,
    completedPomodoros: row.completed_pomodoros,
    completed: row.completed,
    isActive: row.is_active,
    createdAt: new Date(row.created_at).getTime(),
  };
}
