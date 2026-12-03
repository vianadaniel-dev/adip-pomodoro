import { Clock, Flame, Repeat } from 'lucide-react';
import type { DailyStats } from '../types/pomodoro';
import { formatMinutesSummary } from '../utils/time';

interface DailyStatsProps {
  stats: DailyStats;
  completedFocusInCycle: number;
  longBreakInterval: number;
}

export function DailyStats({
  stats,
  completedFocusInCycle,
  longBreakInterval,
}: DailyStatsProps) {
  return (
    <section
      aria-label="Estadísticas del día"
      className="grid grid-cols-3 gap-3"
    >
      <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-3.5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Flame className="h-3.5 w-3.5 text-orange-500" />
          <span>Hoy</span>
        </div>
        <p className="mt-1.5 font-sans text-xl font-bold tabular-nums text-slate-900 dark:text-white">
          {stats.completedPomodoros}
        </p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          pomodoros
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-3.5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Clock className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
          <span>Enfoque</span>
        </div>
        <p className="mt-1.5 font-sans text-xl font-bold tabular-nums text-slate-900 dark:text-white">
          {formatMinutesSummary(stats.totalFocusMinutes)}
        </p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          acumulado hoy
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-3.5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Repeat className="h-3.5 w-3.5 text-emerald-500" />
          <span>Ciclo</span>
        </div>
        <p className="mt-1.5 font-sans text-xl font-bold tabular-nums text-slate-900 dark:text-white">
          {completedFocusInCycle}/{longBreakInterval}
        </p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          para descanso largo
        </p>
      </div>
    </section>
  );
}
