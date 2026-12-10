import { useCallback, useEffect, useRef, useState } from 'react';
import { sessionsApi } from '../services/api';
import {
  DEFAULT_SETTINGS,
  MODE_META,
  getModeDurationMinutes,
  type DailyStats,
  type PomodoroMode,
  type PomodoroSettings,
  type TaskItem,
  type TimerStatus,
} from '../types/pomodoro';
import { sendCompletionNotification } from '../utils/notifications';
import { playCompletionChime, unlockAudio } from '../utils/sound';
import { formatTime, getLocalDateKey } from '../utils/time';

interface TimerState {
  mode: PomodoroMode;
  status: TimerStatus;
  remainingMs: number;
  targetEndTime: number | null;
  completedFocusInCycle: number;
}

interface UsePomodoroOptions {
  initialSettings: PomodoroSettings;
  activeTaskId: string | null;
  onPersistSettings: (nextSettings: PomodoroSettings) => Promise<PomodoroSettings>;
  onTaskUpdated?: (task: TaskItem) => void;
  onFocusStarted?: () => void;
  onBreakEntered?: () => void;
}

function getDurationMs(mode: PomodoroMode, settings: PomodoroSettings): number {
  return getModeDurationMinutes(mode, settings) * 60 * 1000;
}

function createEmptyStats(): DailyStats {
  return {
    date: getLocalDateKey(),
    completedPomodoros: 0,
    totalFocusMinutes: 0,
  };
}

export function usePomodoro({
  initialSettings,
  activeTaskId,
  onPersistSettings,
  onTaskUpdated,
  onFocusStarted,
  onBreakEntered,
}: UsePomodoroOptions) {
  const [settings, setSettings] = useState<PomodoroSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...initialSettings,
  }));

  const [dailyStats, setDailyStats] = useState<DailyStats>(createEmptyStats);

  const [timer, setTimer] = useState<TimerState>(() => ({
    mode: 'focus',
    status: 'idle',
    remainingMs: getDurationMs('focus', initialSettings),
    targetEndTime: null,
    completedFocusInCycle: 0,
  }));

  const timerRef = useRef(timer);
  const settingsRef = useRef(settings);
  const activeTaskIdRef = useRef(activeTaskId);
  const onTaskUpdatedRef = useRef(onTaskUpdated);
  const onFocusStartedRef = useRef(onFocusStarted);
  const onBreakEnteredRef = useRef(onBreakEntered);
  const completingLockRef = useRef(false);

  useEffect(() => {
    timerRef.current = timer;
    settingsRef.current = settings;
    activeTaskIdRef.current = activeTaskId;
    onTaskUpdatedRef.current = onTaskUpdated;
    onFocusStartedRef.current = onFocusStarted;
    onBreakEnteredRef.current = onBreakEntered;
  }, [timer, settings, activeTaskId, onTaskUpdated, onFocusStarted, onBreakEntered]);

  // Fetch today's stats from PostgreSQL on mount
  useEffect(() => {
    let cancelled = false;
    sessionsApi
      .getTodayStats()
      .then(({ stats }) => {
        if (!cancelled) {
          setDailyStats(stats);
        }
      })
      .catch(() => {
        // Keep empty local stats if offline temporarily
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const completeCurrentBlock = useCallback(() => {
    if (completingLockRef.current) {
      return;
    }
    completingLockRef.current = true;

    const prev = timerRef.current;
    const currentSettings = settingsRef.current;
    const completedMode = prev.mode;
    const durationMinutes = getModeDurationMinutes(completedMode, currentSettings);

    let nextMode: PomodoroMode = 'focus';
    let nextCycleCount = prev.completedFocusInCycle;

    if (completedMode === 'focus') {
      const incrementedCycle = prev.completedFocusInCycle + 1;
      if (incrementedCycle >= currentSettings.longBreakInterval) {
        nextMode = 'longBreak';
        nextCycleCount = 0;
      } else {
        nextMode = 'shortBreak';
        nextCycleCount = incrementedCycle;
      }

      // Optimistic stats update while persisting session in PostgreSQL
      const todayKey = getLocalDateKey();
      setDailyStats((prevStats) => {
        const base =
          prevStats.date === todayKey
            ? prevStats
            : { date: todayKey, completedPomodoros: 0, totalFocusMinutes: 0 };
        return {
          date: todayKey,
          completedPomodoros: base.completedPomodoros + 1,
          totalFocusMinutes: base.totalFocusMinutes + durationMinutes,
        };
      });
    }

    // Persist completed block to backend PostgreSQL
    void sessionsApi
      .recordSession({
        mode: completedMode,
        durationMinutes,
        taskId: completedMode === 'focus' ? activeTaskIdRef.current : null,
      })
      .then(({ stats, updatedTask }) => {
        setDailyStats(stats);
        if (updatedTask) {
          onTaskUpdatedRef.current?.(updatedTask);
        }
      })
      .catch((err) => {
        console.error('[ADIP] Error al registrar sesión Pomodoro:', err);
      });

    if (currentSettings.soundEnabled) {
      playCompletionChime(completedMode, currentSettings.soundVolume);
    }
    sendCompletionNotification(completedMode, nextMode);

    const shouldAutoStart =
      completedMode === 'focus'
        ? currentSettings.autoStartBreaks
        : currentSettings.autoStartFocus;

    const nextDurationMs = getDurationMs(nextMode, currentSettings);

    setTimer({
      mode: nextMode,
      status: shouldAutoStart ? 'running' : 'idle',
      remainingMs: nextDurationMs,
      targetEndTime: shouldAutoStart ? Date.now() + nextDurationMs : null,
      completedFocusInCycle: nextCycleCount,
    });

    if (nextMode === 'shortBreak' || nextMode === 'longBreak') {
      onBreakEnteredRef.current?.();
    } else if (nextMode === 'focus' && shouldAutoStart) {
      onFocusStartedRef.current?.();
    }

    queueMicrotask(() => {
      completingLockRef.current = false;
    });
  }, []);

  // High-precision timer loop anchored to Date.now() vs targetEndTime
  useEffect(() => {
    if (timer.status !== 'running' || timer.targetEndTime === null) {
      return;
    }

    const targetEnd = timer.targetEndTime;

    const syncClock = () => {
      const diff = targetEnd - Date.now();
      if (diff <= 0) {
        completeCurrentBlock();
      } else {
        setTimer((prev) =>
          prev.status === 'running' && prev.targetEndTime === targetEnd
            ? { ...prev, remainingMs: diff }
            : prev
        );
      }
    };

    const intervalId = window.setInterval(syncClock, 250);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncClock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [timer.status, timer.targetEndTime, completeCurrentBlock]);

  const totalDurationMs = getDurationMs(timer.mode, settings);
  const maxSeconds = Math.round(totalDurationMs / 1000);
  const formattedTime = formatTime(timer.remainingMs, maxSeconds);
  const progress =
    totalDurationMs > 0
      ? Math.min(1, Math.max(0, 1 - timer.remainingMs / totalDurationMs))
      : 0;

  useEffect(() => {
    if (timer.status === 'idle') {
      document.title = 'ADIP — Tu ritmo. Tu enfoque. Tu productividad.';
      return;
    }
    const modeLabel = MODE_META[timer.mode].label;
    document.title = `[${formattedTime}] ${modeLabel} — ADIP`;
  }, [formattedTime, timer.mode, timer.status]);

  const start = useCallback(() => {
    unlockAudio();
    const current = timerRef.current;
    if (current.status === 'running') {
      return;
    }

    setTimer((prev) => {
      if (prev.status === 'running') {
        return prev;
      }
      const durationToUse =
        prev.remainingMs > 0
          ? prev.remainingMs
          : getDurationMs(prev.mode, settingsRef.current);
      return {
        ...prev,
        status: 'running',
        remainingMs: durationToUse,
        targetEndTime: Date.now() + durationToUse,
      };
    });

    if (current.mode === 'focus') {
      onFocusStartedRef.current?.();
    } else {
      onBreakEnteredRef.current?.();
    }
  }, []);

  const pause = useCallback(() => {
    setTimer((prev) => {
      if (prev.status !== 'running') {
        return prev;
      }
      const remaining =
        prev.targetEndTime !== null
          ? Math.max(0, prev.targetEndTime - Date.now())
          : prev.remainingMs;
      return {
        ...prev,
        status: 'paused',
        remainingMs: remaining,
        targetEndTime: null,
      };
    });
  }, []);

  const reset = useCallback(() => {
    setTimer((prev) => ({
      ...prev,
      status: 'idle',
      remainingMs: getDurationMs(prev.mode, settingsRef.current),
      targetEndTime: null,
    }));
  }, []);

  const selectMode = useCallback((nextMode: PomodoroMode) => {
    setTimer((prev) => ({
      ...prev,
      mode: nextMode,
      status: 'idle',
      remainingMs: getDurationMs(nextMode, settingsRef.current),
      targetEndTime: null,
    }));
    if (nextMode === 'shortBreak' || nextMode === 'longBreak') {
      onBreakEnteredRef.current?.();
    }
  }, []);

  const skip = useCallback(() => {
    const prev = timerRef.current;
    let nextMode: PomodoroMode = 'focus';
    let nextCycle = prev.completedFocusInCycle;

    if (prev.mode === 'focus') {
      nextMode =
        prev.completedFocusInCycle + 1 >= settingsRef.current.longBreakInterval
          ? 'longBreak'
          : 'shortBreak';
      if (nextMode === 'longBreak') {
        nextCycle = 0;
      }
    }

    setTimer({
      mode: nextMode,
      status: 'idle',
      remainingMs: getDurationMs(nextMode, settingsRef.current),
      targetEndTime: null,
      completedFocusInCycle: nextCycle,
    });

    if (nextMode === 'shortBreak' || nextMode === 'longBreak') {
      onBreakEnteredRef.current?.();
    }
  }, []);

  const updateSettings = useCallback(
    (nextSettings: PomodoroSettings) => {
      setSettings(nextSettings);
      setTimer((prev) => {
        if (prev.status !== 'idle') {
          return prev;
        }
        return {
          ...prev,
          remainingMs: getDurationMs(prev.mode, nextSettings),
        };
      });
      void onPersistSettings(nextSettings).catch((err) => {
        console.error('[ADIP] Error guardando configuración:', err);
      });
    },
    [onPersistSettings]
  );

  const toggleSound = useCallback(() => {
    unlockAudio();
    const next = {
      ...settingsRef.current,
      soundEnabled: !settingsRef.current.soundEnabled,
    };
    updateSettings(next);
  }, [updateSettings]);

  const toggleSpotifyAutoSync = useCallback(() => {
    const next = {
      ...settingsRef.current,
      spotifyAutoSync: !settingsRef.current.spotifyAutoSync,
    };
    updateSettings(next);
  }, [updateSettings]);

  return {
    mode: timer.mode,
    status: timer.status,
    formattedTime,
    progress,
    completedFocusInCycle: timer.completedFocusInCycle,
    settings,
    dailyStats,
    start,
    pause,
    reset,
    skip,
    selectMode,
    updateSettings,
    toggleSound,
    toggleSpotifyAutoSync,
  };
}
