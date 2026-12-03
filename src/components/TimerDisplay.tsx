import { Pause, Play, RotateCcw, SkipForward, Target } from 'lucide-react';
import {
  MODE_META,
  type PomodoroMode,
  type TaskItem,
  type TimerStatus,
} from '../types/pomodoro';

interface TimerDisplayProps {
  mode: PomodoroMode;
  status: TimerStatus;
  formattedTime: string;
  progress: number;
  completedFocusInCycle: number;
  longBreakInterval: number;
  activeTask: TaskItem | null;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onSkip: () => void;
}

const SVG_SIZE = 276;
const STROKE_WIDTH = 10;
const RADIUS = (SVG_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function TimerDisplay({
  mode,
  status,
  formattedTime,
  progress,
  completedFocusInCycle,
  longBreakInterval,
  activeTask,
  onStart,
  onPause,
  onReset,
  onSkip,
}: TimerDisplayProps) {
  const meta = MODE_META[mode];
  const strokeDashoffset = CIRCUMFERENCE * (1 - progress);
  const isRunning = status === 'running';

  return (
    <section className="flex flex-col items-center">
      <span
        className={`mb-5 inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold tracking-wide ${meta.badgeBgClass}`}
      >
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: meta.ringStroke }}
        />
        {meta.tagline}
      </span>

      <div className="relative flex items-center justify-center">
        <svg
          width={SVG_SIZE}
          height={SVG_SIZE}
          viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
          className="-rotate-90 drop-shadow-sm"
          aria-hidden="true"
        >
          <circle
            cx={SVG_SIZE / 2}
            cy={SVG_SIZE / 2}
            r={RADIUS}
            fill="none"
            strokeWidth={STROKE_WIDTH}
            className={meta.ringTrackClass}
          />
          <circle
            cx={SVG_SIZE / 2}
            cy={SVG_SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={meta.ringStroke}
            strokeWidth={STROKE_WIDTH}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={strokeDashoffset}
            className="transition-[stroke-dashoffset,stroke] duration-300 ease-out"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <time
            aria-live="polite"
            className="font-sans text-6xl font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-white sm:text-[68px]"
          >
            {formattedTime}
          </time>
          <span className="mt-1 text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
            {status === 'running'
              ? 'En curso'
              : status === 'paused'
                ? 'En pausa'
                : 'Listo'}
          </span>

          <div
            className="mt-3 flex items-center gap-1.5"
            title={`Ciclo hacia descanso largo (${completedFocusInCycle}/${longBreakInterval})`}
          >
            {Array.from({ length: longBreakInterval }, (_, index) => {
              const filled = index < completedFocusInCycle;
              return (
                <span
                  key={index}
                  className={`h-2 w-2 rounded-full transition-colors ${
                    filled
                      ? meta.accentBgClass
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <button
          type="button"
          onClick={onReset}
          aria-label="Reiniciar ciclo actual"
          title="Reiniciar ciclo"
          className="rounded-2xl border border-slate-200 bg-white/90 p-3.5 text-slate-600 shadow-sm transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <RotateCcw className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={isRunning ? onPause : onStart}
          className={`inline-flex min-w-[164px] items-center justify-center gap-2.5 rounded-2xl px-7 py-4 text-base font-bold text-white shadow-lg transition active:scale-[0.98] ${meta.accentBgClass} ${meta.accentHoverBgClass}`}
        >
          {isRunning ? (
            <>
              <Pause className="h-5 w-5 fill-current" />
              Pausar
            </>
          ) : (
            <>
              <Play className="h-5 w-5 fill-current" />
              {status === 'paused' ? 'Reanudar' : 'Iniciar'}
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onSkip}
          aria-label="Saltar al siguiente estado"
          title="Saltar bloque"
          className="rounded-2xl border border-slate-200 bg-white/90 p-3.5 text-slate-600 shadow-sm transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <SkipForward className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-5 min-h-[38px]">
        {activeTask ? (
          <div className="inline-flex max-w-xs items-center gap-2 rounded-xl border border-slate-200/80 bg-white/80 px-3.5 py-1.5 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900/70 sm:max-w-md">
            <Target className={`h-3.5 w-3.5 shrink-0 ${meta.accentTextClass}`} />
            <span className="truncate font-medium text-slate-700 dark:text-slate-200">
              {activeTask.title}
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-slate-500 dark:text-slate-400">
              {activeTask.completedPomodoros}/{activeTask.estimatedPomodoros}
            </span>
          </div>
        ) : (
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Selecciona una tarea para vincular este bloque de enfoque
          </p>
        )}
      </div>
    </section>
  );
}
