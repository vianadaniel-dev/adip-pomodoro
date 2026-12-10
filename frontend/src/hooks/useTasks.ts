import { useCallback, useEffect, useState } from 'react';
import { tasksApi } from '../services/api';
import type { TaskItem } from '../types/pomodoro';

export function useTasks(userId: string) {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTasks = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { tasks: serverTasks } = await tasksApi.list();
      setTasks(serverTasks);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las tareas.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTasks();
  }, [userId, loadTasks]);

  const addTask = useCallback(async (title: string, estimatedPomodoros: number) => {
    const trimmed = title.trim();
    if (!trimmed) {
      return;
    }
    setError(null);
    try {
      const clampedEstimate = Math.max(1, Math.min(20, estimatedPomodoros));
      const { task } = await tasksApi.create(trimmed, clampedEstimate);
      setTasks((prev) => {
        const normalizedPrev = task.isActive
          ? prev.map((item) => ({ ...item, isActive: false }))
          : prev;
        return [task, ...normalizedPrev];
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la tarea.');
    }
  }, []);

  const updateTask = useCallback(
    async (
      id: string,
      updates: Partial<Pick<TaskItem, 'title' | 'estimatedPomodoros'>>
    ) => {
      setError(null);
      try {
        const { task } = await tasksApi.update(id, {
          ...(updates.title !== undefined ? { title: updates.title.trim() } : {}),
          ...(updates.estimatedPomodoros !== undefined
            ? { estimatedPomodoros: Math.max(1, Math.min(20, updates.estimatedPomodoros)) }
            : {}),
        });
        setTasks((prev) => prev.map((item) => (item.id === id ? task : item)));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No se pudo actualizar la tarea.');
      }
    },
    []
  );

  const deleteTask = useCallback(async (id: string) => {
    setError(null);
    const snapshot = tasks;
    setTasks((prev) => prev.filter((item) => item.id !== id));
    try {
      await tasksApi.remove(id);
    } catch (err) {
      setTasks(snapshot);
      setError(err instanceof Error ? err.message : 'No se pudo eliminar la tarea.');
    }
  }, [tasks]);

  const toggleTaskCompleted = useCallback(
    async (id: string) => {
      const target = tasks.find((item) => item.id === id);
      if (!target) {
        return;
      }
      const nextCompleted = !target.completed;
      setTasks((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, completed: nextCompleted } : item
        )
      );
      try {
        const { task } = await tasksApi.update(id, { completed: nextCompleted });
        setTasks((prev) => prev.map((item) => (item.id === id ? task : item)));
      } catch (err) {
        setTasks((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, completed: target.completed } : item
          )
        );
        setError(err instanceof Error ? err.message : 'No se pudo actualizar la tarea.');
      }
    },
    [tasks]
  );

  const selectActiveTask = useCallback(
    async (id: string | null) => {
      const currentActive = tasks.find((item) => item.isActive) ?? null;
      const targetId = currentActive?.id === id ? null : id;

      setTasks((prev) =>
        prev.map((item) => ({ ...item, isActive: item.id === targetId }))
      );

      try {
        if (targetId) {
          const { task } = await tasksApi.update(targetId, { isActive: true });
          setTasks((prev) =>
            prev.map((item) =>
              item.id === task.id ? task : { ...item, isActive: false }
            )
          );
        } else if (currentActive) {
          await tasksApi.update(currentActive.id, { isActive: false });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No se pudo cambiar la tarea activa.');
        void loadTasks();
      }
    },
    [tasks, loadTasks]
  );

  const applyServerTaskUpdate = useCallback((updatedTask: TaskItem) => {
    setTasks((prev) =>
      prev.map((item) => (item.id === updatedTask.id ? updatedTask : item))
    );
  }, []);

  const clearCompletedTasks = useCallback(async () => {
    setError(null);
    const snapshot = tasks;
    setTasks((prev) => prev.filter((item) => !item.completed));
    try {
      await tasksApi.clearCompleted();
    } catch (err) {
      setTasks(snapshot);
      setError(
        err instanceof Error ? err.message : 'No se pudieron limpiar las tareas completadas.'
      );
    }
  }, [tasks]);

  const activeTask = tasks.find((item) => item.isActive) ?? null;

  return {
    tasks,
    activeTask,
    activeTaskId: activeTask?.id ?? null,
    isLoading,
    error,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskCompleted,
    selectActiveTask,
    applyServerTaskUpdate,
    clearCompletedTasks,
  };
}
