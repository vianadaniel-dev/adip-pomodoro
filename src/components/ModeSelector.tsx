import { MODE_META, type PomodoroMode } from '../types/pomodoro';

interface ModeSelectorProps {
  mode: PomodoroMode;
  onSelectMode: (mode: PomodoroMode) => void;
}

const MODES: PomodoroMode[] = ['focus', 'shortBreak', 'longBreak'];

export function ModeSelector({ mode, onSelectMode }: ModeSelectorProps) {
  return (
    <div
      role="tablist"
      aria-label="Modos del temporizador"
      className="inline-grid w-full max-w-md grid-cols-3 gap-1 rounded-2xl border border-slate-200/80 bg-white/70 p-1.5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70"
    >
      {MODES.map((itemMode) => {
        const isActive = itemMode === mode;
        const meta = MODE_META[itemMode];

        return (
          <button
            key={itemMode}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectMode(itemMode)}
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition sm:text-sm ${
              isActive
                ? `${meta.accentBgClass} text-white shadow-sm`
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
            }`}
          >
            {meta.label}
          </button>
        );
      })}
    </div>
  );
}
