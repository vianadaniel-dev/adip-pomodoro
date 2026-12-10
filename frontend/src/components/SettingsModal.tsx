import { useEffect, useState, type FormEvent } from 'react';
import { Music2, RotateCcw, Volume2, X } from 'lucide-react';
import { DEFAULT_SETTINGS, type PomodoroSettings } from '../types/pomodoro';
import { playCompletionChime, unlockAudio } from '../utils/sound';

interface SettingsModalProps {
  settings: PomodoroSettings;
  onSave: (nextSettings: PomodoroSettings) => void;
  onClose: () => void;
}

function clampInt(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) {
    return min;
  }
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function SettingsModal({ settings, onSave, onClose }: SettingsModalProps) {
  const [draft, setDraft] = useState<PomodoroSettings>(settings);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSave({
      ...draft,
      focusDuration: clampInt(draft.focusDuration, 1, 120),
      shortBreakDuration: clampInt(draft.shortBreakDuration, 1, 60),
      longBreakDuration: clampInt(draft.longBreakDuration, 1, 60),
      longBreakInterval: clampInt(draft.longBreakInterval, 2, 10),
    });
    onClose();
  };

  const handleTestSound = () => {
    unlockAudio();
    playCompletionChime('focus', draft.soundVolume);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="adip-modal-backdrop"
      onClick={onClose}
    >
      <div className="adip-modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-center justify-between">
          <h2
            id="settings-modal-title"
            className="font-sans text-lg font-bold text-slate-900 dark:text-white"
          >
            Configuración de ADIP
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configuración"
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Duración (minutos)
            </h3>
            <div className="grid grid-cols-3 gap-3">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Enfoque
                </span>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={draft.focusDuration}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      focusDuration: Number(e.target.value),
                    }))
                  }
                  className="adip-input w-full rounded-xl px-3 py-2 text-sm font-semibold tabular-nums"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Corto
                </span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={draft.shortBreakDuration}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      shortBreakDuration: Number(e.target.value),
                    }))
                  }
                  className="adip-input w-full rounded-xl px-3 py-2 text-sm font-semibold tabular-nums"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Largo
                </span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={draft.longBreakDuration}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      longBreakDuration: Number(e.target.value),
                    }))
                  }
                  className="adip-input w-full rounded-xl px-3 py-2 text-sm font-semibold tabular-nums"
                />
              </label>
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <label className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Pomodoros antes de descanso largo
              </span>
              <input
                type="number"
                min={2}
                max={10}
                value={draft.longBreakInterval}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    longBreakInterval: Number(e.target.value),
                  }))
                }
                className="adip-input w-16 rounded-xl px-2.5 py-1.5 text-center text-sm font-semibold tabular-nums"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Auto-iniciar descansos
              </span>
              <input
                type="checkbox"
                checked={draft.autoStartBreaks}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    autoStartBreaks: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 accent-adip-terracotta"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Auto-iniciar enfoque
              </span>
              <input
                type="checkbox"
                checked={draft.autoStartFocus}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    autoStartFocus: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 accent-adip-terracotta"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4">
              <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                <Music2 className="h-4 w-4 text-adip-terracotta" />
                Spotify: reproducir en Enfoque y pausar en Descansos
              </span>
              <input
                type="checkbox"
                checked={draft.spotifyAutoSync}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    spotifyAutoSync: e.target.checked,
                  }))
                }
                className="h-4 w-4 shrink-0 rounded border-slate-300 accent-adip-terracotta"
              />
            </label>
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={draft.soundEnabled}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      soundEnabled: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-300 accent-adip-terracotta"
                />
                Alerta sonora al finalizar
              </label>

              <button
                type="button"
                onClick={handleTestSound}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-adip-indigo-ring transition hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/50"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Probar
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Volumen
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={draft.soundVolume}
                disabled={!draft.soundEnabled}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    soundVolume: Number(e.target.value),
                  }))
                }
                className="h-1.5 flex-1 cursor-pointer accent-adip-terracotta disabled:opacity-40"
              />
              <span className="w-9 text-right text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                {Math.round(draft.soundVolume * 100)}%
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setDraft(DEFAULT_SETTINGS)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="adip-primary-brand-btn rounded-xl px-5 py-2 text-sm font-semibold"
              >
                Guardar
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
