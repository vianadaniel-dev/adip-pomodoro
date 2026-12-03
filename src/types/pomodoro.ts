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
}

export interface TaskItem {
  id: string;
  title: string;
  estimatedPomodoros: number;
  completedPomodoros: number;
  completed: boolean;
  createdAt: number;
}

export interface DailyStats {
  date: string;
  completedPomodoros: number;
  totalFocusMinutes: number;
}

export interface ModeThemeMeta {
  label: string;
  shortLabel: string;
  tagline: string;
  ringStroke: string;
  ringTrackClass: string;
  accentTextClass: string;
  accentBgClass: string;
  accentHoverBgClass: string;
  badgeBgClass: string;
  glowClass: string;
  pageTintClass: string;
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
};

export const MODE_META: Record<PomodoroMode, ModeThemeMeta> = {
  focus: {
    label: 'Enfoque',
    shortLabel: 'Enfoque',
    tagline: 'Bloque de concentración profunda',
    ringStroke: '#F97316',
    ringTrackClass: 'stroke-indigo-200/70 dark:stroke-indigo-950',
    accentTextClass: 'text-orange-600 dark:text-orange-400',
    accentBgClass: 'bg-orange-500',
    accentHoverBgClass: 'hover:bg-orange-600',
    badgeBgClass:
      'bg-orange-500/10 text-orange-700 border-orange-500/20 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30',
    glowClass: 'from-indigo-500/10 via-orange-500/10 to-transparent dark:from-indigo-500/15 dark:via-orange-500/10',
    pageTintClass: 'bg-slate-50 dark:bg-[#0B0A1A]',
  },
  shortBreak: {
    label: 'Descanso Corto',
    shortLabel: 'Descanso',
    tagline: 'Pausa breve para oxigenar la mente',
    ringStroke: '#10B981',
    ringTrackClass: 'stroke-emerald-200/70 dark:stroke-emerald-950',
    accentTextClass: 'text-emerald-600 dark:text-emerald-400',
    accentBgClass: 'bg-emerald-500',
    accentHoverBgClass: 'hover:bg-emerald-600',
    badgeBgClass:
      'bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    glowClass: 'from-emerald-500/15 via-teal-500/5 to-transparent dark:from-emerald-500/15 dark:via-teal-500/10',
    pageTintClass: 'bg-emerald-50/40 dark:bg-[#071512]',
  },
  longBreak: {
    label: 'Descanso Largo',
    shortLabel: 'Largo',
    tagline: 'Recuperación completa tras tu ciclo',
    ringStroke: '#0EA5E9',
    ringTrackClass: 'stroke-sky-200/70 dark:stroke-sky-950',
    accentTextClass: 'text-sky-600 dark:text-sky-400',
    accentBgClass: 'bg-sky-500',
    accentHoverBgClass: 'hover:bg-sky-600',
    badgeBgClass:
      'bg-sky-500/10 text-sky-700 border-sky-500/20 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
    glowClass: 'from-sky-500/15 via-indigo-500/5 to-transparent dark:from-sky-500/15 dark:via-indigo-500/10',
    pageTintClass: 'bg-sky-50/40 dark:bg-[#08121E]',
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
