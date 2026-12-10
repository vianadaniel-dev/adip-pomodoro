import { Clock, Flame, Repeat } from 'lucide-react';
import type { DailyStats as DailyStatsData } from '../types/pomodoro';
import { formatMinutesSummary } from '../utils/time';

interface DailyStatsProps {
  stats: DailyStatsData;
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
      <div className="adip-stat-card p-3.5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Flame className="h-3.5 w-3.5 text-adip-terracotta" />
          <span>Hoy</span>
        </div>
        <p className="mt-1.5 font-sans text-xl font-bold tabular-nums text-slate-900 dark:text-white">
          {stats.completedPomodoros}
        </p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          pomodoros
        </p>
      </div>

      <div className="adip-stat-card p-3.5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Clock className="h-3.5 w-3.5 text-adip-indigo-ring dark:text-indigo-400" />
          <span>Enfoque</span>
        </div>
        <p className="mt-1.5 font-sans text-xl font-bold tabular-nums text-slate-900 dark:text-white">
          {formatMinutesSummary(stats.totalFocusMinutes)}
        </p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          acumulado hoy
        </p>
      </div>

      <div className="adip-stat-card p-3.5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Repeat className="h-3.5 w-3.5 text-adip-sage" />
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
