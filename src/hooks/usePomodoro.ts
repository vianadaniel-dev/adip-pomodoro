import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocalStorage } from './useLocalStorage';
import {
  DEFAULT_SETTINGS,
  MODE_META,
  getModeDurationMinutes,
  type DailyStats,
  type PomodoroMode,
  type PomodoroSettings,
  type TimerStatus,
} from '../types/pomodoro';
import { formatTime, getLocalDateKey } from '../utils/time';
import { playCompletionChime, unlockAudio } from '../utils/sound';
import { sendCompletionNotification } from '../utils/notifications';

const SETTINGS_STORAGE_KEY = 'adip-settings';
const STATS_STORAGE_KEY = 'adip-daily-stats';

interface TimerState {
  mode: PomodoroMode;
  status: TimerStatus;
  remainingMs: number;
  targetEndTime: number | null;
  completedFocusInCycle: number;
}

interface UsePomodoroOptions {
  onFocusComplete?: () => void;
}

function getDurationMs(mode: PomodoroMode, settings: PomodoroSettings): number {
  return getModeDurationMinutes(mode, settings) * 60 * 1000;
}

function createTodayStats(): DailyStats {
  return {
    date: getLocalDateKey(),
    completedPomodoros: 0,
    totalFocusMinutes: 0,
  };
}

export function usePomodoro({ onFocusComplete }: UsePomodoroOptions = {}) {
  const [settings, setSettings] = useLocalStorage<PomodoroSettings>(
    SETTINGS_STORAGE_KEY,
    DEFAULT_SETTINGS
  );

  const [storedStats, setStoredStats] = useLocalStorage<DailyStats>(
    STATS_STORAGE_KEY,
    createTodayStats()
  );

  const todayKey = getLocalDateKey();
  const dailyStats: DailyStats =
    storedStats.date === todayKey
      ? storedStats
      : { date: todayKey, completedPomodoros: 0, totalFocusMinutes: 0 };

  const [timer, setTimer] = useState<TimerState>(() => ({
    mode: 'focus',
    status: 'idle',
    remainingMs: getDurationMs('focus', settings),
    targetEndTime: null,
    completedFocusInCycle: 0,
  }));

  const timerRef = useRef(timer);
  const settingsRef = useRef(settings);
  const onFocusCompleteRef = useRef(onFocusComplete);
  const completingLockRef = useRef(false);

  useEffect(() => {
    timerRef.current = timer;
    settingsRef.current = settings;
    onFocusCompleteRef.current = onFocusComplete;
  }, [timer, settings, onFocusComplete]);

  const completeCurrentBlock = useCallback(() => {
    if (completingLockRef.current) {
      return;
    }
    completingLockRef.current = true;

    const prev = timerRef.current;
    const currentSettings = settingsRef.current;
    const completedMode = prev.mode;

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

      const currentDate = getLocalDateKey();
      setStoredStats((prevStats) => {
        const base =
          prevStats.date === currentDate
            ? prevStats
            : { date: currentDate, completedPomodoros: 0, totalFocusMinutes: 0 };
        return {
          date: currentDate,
          completedPomodoros: base.completedPomodoros + 1,
          totalFocusMinutes:
            base.totalFocusMinutes + currentSettings.focusDuration,
        };
      });

      onFocusCompleteRef.current?.();
    }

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

    queueMicrotask(() => {
      completingLockRef.current = false;
    });
  }, [setStoredStats]);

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

  // Dynamic browser tab title
  useEffect(() => {
    if (timer.status === 'idle') {
      document.title = 'ADIP — Tu ritmo. Tu enfoque. Tu productividad.';
      return;
    }
    const modeLabel = MODE_META[timer.mode].label;
    document.title = `[${formattedTime}] ${modeLabel} - Pomodoro App`;
  }, [formattedTime, timer.mode, timer.status]);

  const start = useCallback(() => {
    unlockAudio();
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
  }, []);

  const skip = useCallback(() => {
    setTimer((prev) => {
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

      return {
        mode: nextMode,
        status: 'idle',
        remainingMs: getDurationMs(nextMode, settingsRef.current),
        targetEndTime: null,
        completedFocusInCycle: nextCycle,
      };
    });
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
    },
    [setSettings]
  );

  const toggleSound = useCallback(() => {
    unlockAudio();
    setSettings((prev) => ({
      ...prev,
      soundEnabled: !prev.soundEnabled,
    }));
  }, [setSettings]);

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
  };
}
