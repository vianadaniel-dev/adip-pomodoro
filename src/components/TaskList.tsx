import { useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Circle,
  Pencil,
  Plus,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { MODE_META, type PomodoroMode, type TaskItem } from '../types/pomodoro';

interface TaskListProps {
  mode: PomodoroMode;
  tasks: TaskItem[];
  activeTaskId: string | null;
  onAddTask: (title: string, estimatedPomodoros: number) => void;
  onUpdateTask: (
    id: string,
    updates: Partial<Pick<TaskItem, 'title' | 'estimatedPomodoros'>>
  ) => void;
  onDeleteTask: (id: string) => void;
  onToggleCompleted: (id: string) => void;
  onSelectActiveTask: (id: string | null) => void;
  onClearCompleted: () => void;
}

export function TaskList({
  mode,
  tasks,
  activeTaskId,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onToggleCompleted,
  onSelectActiveTask,
  onClearCompleted,
}: TaskListProps) {
  const [newTitle, setNewTitle] = useState('');
  const [newEstimate, setNewEstimate] = useState(2);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editEstimate, setEditEstimate] = useState(1);

  const meta = MODE_META[mode];
  const hasCompleted = tasks.some((task) => task.completed);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!newTitle.trim()) {
      return;
    }
    onAddTask(newTitle, newEstimate);
    setNewTitle('');
    setNewEstimate(2);
  };

  const startEditing = (task: TaskItem) => {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditEstimate(task.estimatedPomodoros);
  };

  const saveEdit = (id: string) => {
    if (editTitle.trim()) {
      onUpdateTask(id, {
        title: editTitle,
        estimatedPomodoros: editEstimate,
      });
    }
    setEditingId(null);
  };

  return (
    <section
      aria-label="Gestor de tareas"
      className="flex flex-col rounded-3xl border border-slate-200/80 bg-white/85 p-5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/75 sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-sans text-base font-bold text-slate-900 dark:text-white">
            Tareas de enfoque
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Haz clic en una tarea para vincularla al reloj
          </p>
        </div>

        {hasCompleted && (
          <button
            type="button"
            onClick={onClearCompleted}
            className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            Limpiar completadas
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mb-4 flex flex-col gap-2.5 sm:flex-row">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="¿En qué vas a enfocarte?"
          maxLength={120}
          className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950/60 dark:text-white dark:placeholder:text-slate-500"
        />

        <div className="flex items-center gap-2">
          <label
            htmlFor="new-task-estimate"
            className="text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            Bloques:
          </label>
          <input
            id="new-task-estimate"
            type="number"
            min={1}
            max={20}
            value={newEstimate}
            onChange={(e) =>
              setNewEstimate(Math.max(1, Math.min(20, Number(e.target.value) || 1)))
            }
            className="w-16 rounded-xl border border-slate-200 bg-white px-2.5 py-2.5 text-center text-sm font-semibold tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-white"
          />

          <button
            type="submit"
            disabled={!newTitle.trim()}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none ${meta.accentBgClass} ${meta.accentHoverBgClass}`}
          >
            <Plus className="h-4 w-4" />
            Agregar
          </button>
        </div>
      </form>

      {tasks.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center dark:border-slate-800">
          <Target className="mb-2 h-6 w-6 text-slate-400 dark:text-slate-600" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            Sin tareas pendientes
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            Crea tu primera tarea arriba y asígnale bloques estimados.
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {tasks.map((task) => {
            const isActive = task.id === activeTaskId;
            const isEditing = task.id === editingId;
            const ratio = Math.min(
              100,
              Math.round(
                (task.completedPomodoros / Math.max(1, task.estimatedPomodoros)) * 100
              )
            );

            return (
              <li
                key={task.id}
                className={`group rounded-2xl border p-3.5 transition ${
                  isActive
                    ? 'border-orange-500/40 bg-orange-50/70 shadow-sm dark:border-orange-500/40 dark:bg-orange-950/20'
                    : 'border-slate-200/80 bg-white/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-slate-700'
                }`}
              >
                {isEditing ? (
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveEdit(task.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={editEstimate}
                        onChange={(e) =>
                          setEditEstimate(
                            Math.max(1, Math.min(20, Number(e.target.value) || 1))
                          )
                        }
                        className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-center text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => saveEdit(task.id)}
                        aria-label="Guardar cambios"
                        className="rounded-lg bg-emerald-500 p-1.5 text-white hover:bg-emerald-600"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancelar edición"
                        className="rounded-lg bg-slate-200 p-1.5 text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => onToggleCompleted(task.id)}
                        aria-label={
                          task.completed
                            ? 'Marcar como pendiente'
                            : 'Marcar como completada'
                        }
                        className="mt-0.5 shrink-0 text-slate-400 transition hover:text-emerald-500 dark:text-slate-500"
                      >
                        {task.completed ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                        ) : (
                          <Circle className="h-5 w-5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectActiveTask(task.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`truncate text-sm font-semibold ${
                              task.completed
                                ? 'text-slate-400 line-through dark:text-slate-500'
                                : 'text-slate-800 dark:text-slate-100'
                            }`}
                          >
                            {task.title}
                          </span>
                          {isActive && (
                            <span
                              className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white ${meta.accentBgClass}`}
                            >
                              Activa
                            </span>
                          )}
                        </div>

                        <div className="mt-1.5 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${meta.accentBgClass}`}
                              style={{ width: `${ratio}%` }}
                            />
                          </div>
                          <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                            {task.completedPomodoros}/{task.estimatedPomodoros}
                          </span>
                        </div>
                      </button>
                    </div>

                    <div className="flex shrink-0 items-center gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => startEditing(task)}
                        aria-label="Editar tarea"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label="Eliminar tarea"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
