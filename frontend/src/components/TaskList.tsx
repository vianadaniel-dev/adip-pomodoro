import { useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Circle,
  Loader2,
  Pencil,
  Plus,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import type { TaskItem } from '../types/pomodoro';

interface TaskListProps {
  tasks: TaskItem[];
  activeTaskId: string | null;
  isLoading: boolean;
  error: string | null;
  onAddTask: (title: string, estimatedPomodoros: number) => Promise<void>;
  onUpdateTask: (
    id: string,
    updates: Partial<Pick<TaskItem, 'title' | 'estimatedPomodoros'>>
  ) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
  onToggleCompleted: (id: string) => Promise<void>;
  onSelectActiveTask: (id: string | null) => Promise<void>;
  onClearCompleted: () => Promise<void>;
}

export function TaskList({
  tasks,
  activeTaskId,
  isLoading,
  error,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onToggleCompleted,
  onSelectActiveTask,
  onClearCompleted,
}: TaskListProps) {
  const [newTitle, setNewTitle] = useState('');
  const [newEstimate, setNewEstimate] = useState(2);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editEstimate, setEditEstimate] = useState(1);

  const hasCompleted = tasks.some((task) => task.completed);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!newTitle.trim() || isAdding) {
      return;
    }
    setIsAdding(true);
    try {
      await onAddTask(newTitle, newEstimate);
      setNewTitle('');
      setNewEstimate(2);
    } finally {
      setIsAdding(false);
    }
  };

  const startEditing = (task: TaskItem) => {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditEstimate(task.estimatedPomodoros);
  };

  const saveEdit = async (id: string) => {
    if (editTitle.trim()) {
      await onUpdateTask(id, {
        title: editTitle,
        estimatedPomodoros: editEstimate,
      });
    }
    setEditingId(null);
  };

  return (
    <section aria-label="Gestor de tareas" className="adip-card flex flex-col p-5 sm:p-6">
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
            onClick={() => void onClearCompleted()}
            className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            Limpiar completadas
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="adip-auth-error mb-3">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="mb-4 flex flex-col gap-2.5 sm:flex-row"
      >
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="¿En qué vas a enfocarte?"
          maxLength={120}
          className="adip-input flex-1 rounded-xl px-3.5 py-2.5 text-sm"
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
            className="adip-input w-16 rounded-xl px-2.5 py-2.5 text-center text-sm font-semibold tabular-nums"
          />

          <button
            type="submit"
            disabled={!newTitle.trim() || isAdding}
            className="adip-accent-btn inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none"
          >
            {isAdding ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            Agregar
          </button>
        </div>
      </form>

      {isLoading ? (
        <div className="flex flex-1 items-center justify-center py-10 text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : tasks.length === 0 ? (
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
                className={`group adip-task-item p-3.5 ${
                  isActive ? 'adip-task-item-active' : ''
                }`}
              >
                {isEditing ? (
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void saveEdit(task.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                      className="adip-input flex-1 rounded-lg px-2.5 py-1.5 text-sm"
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
                        className="adip-input w-16 rounded-lg px-2 py-1.5 text-center text-sm tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => void saveEdit(task.id)}
                        aria-label="Guardar cambios"
                        className="rounded-lg bg-adip-sage p-1.5 text-white hover:bg-adip-sage-hover"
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
                        onClick={() => void onToggleCompleted(task.id)}
                        aria-label={
                          task.completed
                            ? 'Marcar como pendiente'
                            : 'Marcar como completada'
                        }
                        className="mt-0.5 shrink-0 text-slate-400 transition hover:text-adip-sage dark:text-slate-500"
                      >
                        {task.completed ? (
                          <CheckCircle2 className="h-5 w-5 text-adip-sage" />
                        ) : (
                          <Circle className="h-5 w-5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => void onSelectActiveTask(task.id)}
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
                            <span className="adip-task-active-pill shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                              Activa
                            </span>
                          )}
                        </div>

                        <div className="mt-1.5 flex items-center gap-2">
                          <div className="adip-task-progress-track h-1.5 flex-1 overflow-hidden rounded-full">
                            <div
                              className="adip-task-progress-fill h-full rounded-full"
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
                        onClick={() => void onDeleteTask(task.id)}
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
