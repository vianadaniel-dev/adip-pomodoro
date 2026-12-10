export type PomodoroMode = 'focus' | 'shortBreak' | 'longBreak';

export type TimerStatus = 'idle' | 'running' | 'paused';

export type ThemeMode = 'light' | 'dark';

export interface PomodoroSettings {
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

export interface TaskItem {
  id: string;
  title: string;
  estimatedPomodoros: number;
  completedPomodoros: number;
  completed: boolean;
  isActive: boolean;
  createdAt: number;
}

export interface DailyStats {
  date: string;
  completedPomodoros: number;
  totalFocusMinutes: number;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  settings: PomodoroSettings;
  spotifyConnected: boolean;
  createdAt: string;
}

export interface SpotifyConnectionStatus {
  configured: boolean;
  connected: boolean;
  displayName: string | null;
  product: string | null;
  isPremium: boolean;
}

export interface SpotifyTrack {
  id: string;
  name: string;
  artists: string;
  album: string;
  albumArt: string | null;
  durationMs: number;
  progressMs: number;
  uri: string;
}

export interface SpotifyPlaybackState {
  connected: boolean;
  isPlaying: boolean;
  hasActiveDevice: boolean;
  deviceName: string | null;
  deviceType: string | null;
  isPremium: boolean;
  product: string | null;
  contextUri: string | null;
  track: SpotifyTrack | null;
}

export interface SpotifyPlaylist {
  id: string;
  name: string;
  uri: string;
  imageUrl: string | null;
  trackCount: number;
  owner: string;
}

export interface ModeThemeMeta {
  label: string;
  shortLabel: string;
  tagline: string;
}

export const DEFAULT_SETTINGS: PomodoroSettings = {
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

export const MODE_META: Record<PomodoroMode, ModeThemeMeta> = {
  focus: {
    label: 'Enfoque',
    shortLabel: 'Enfoque',
    tagline: 'Bloque de concentración profunda',
  },
  shortBreak: {
    label: 'Descanso Corto',
    shortLabel: 'Descanso',
    tagline: 'Pausa breve para oxigenar la mente',
  },
  longBreak: {
    label: 'Descanso Largo',
    shortLabel: 'Largo',
    tagline: 'Recuperación completa tras tu ciclo',
  },
};

export function getModeDurationMinutes(
  mode: PomodoroMode,
  settings: PomodoroSettings
): number {
  const durationMap: Record<PomodoroMode, number> = {
    focus: settings.focusDuration,
    shortBreak: settings.shortBreakDuration,
    longBreak: settings.longBreakDuration,
  };
  return durationMap[mode];
}
