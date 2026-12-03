import { useCallback } from 'react';
import { useLocalStorage } from './useLocalStorage';
import type { TaskItem } from '../types/pomodoro';

const TASKS_STORAGE_KEY = 'adip-tasks';
const ACTIVE_TASK_STORAGE_KEY = 'adip-active-task-id';

function generateTaskId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function useTasks() {
  const [tasks, setTasks] = useLocalStorage<TaskItem[]>(TASKS_STORAGE_KEY, []);
  const [activeTaskId, setActiveTaskId] = useLocalStorage<string | null>(
    ACTIVE_TASK_STORAGE_KEY,
    null
  );

  const addTask = useCallback(
    (title: string, estimatedPomodoros: number) => {
      const trimmed = title.trim();
      if (!trimmed) {
        return;
      }

      const newTask: TaskItem = {
        id: generateTaskId(),
        title: trimmed,
        estimatedPomodoros: Math.max(1, Math.min(20, estimatedPomodoros)),
        completedPomodoros: 0,
        completed: false,
        createdAt: Date.now(),
      };

      setTasks((prev) => [newTask, ...prev]);
      setActiveTaskId((prevActive) => prevActive ?? newTask.id);
    },
    [setActiveTaskId, setTasks]
  );

  const updateTask = useCallback(
    (
      id: string,
      updates: Partial<Pick<TaskItem, 'title' | 'estimatedPomodoros'>>
    ) => {
      setTasks((prev) =>
        prev.map((task) => {
          if (task.id !== id) {
            return task;
          }
          const nextTitle =
            updates.title !== undefined ? updates.title.trim() || task.title : task.title;
          const nextEstimated =
            updates.estimatedPomodoros !== undefined
              ? Math.max(1, Math.min(20, updates.estimatedPomodoros))
              : task.estimatedPomodoros;

          return {
            ...task,
            title: nextTitle,
            estimatedPomodoros: nextEstimated,
          };
        })
      );
    },
    [setTasks]
  );

  const deleteTask = useCallback(
    (id: string) => {
      setTasks((prev) => prev.filter((task) => task.id !== id));
      setActiveTaskId((prevActive) => (prevActive === id ? null : prevActive));
    },
    [setActiveTaskId, setTasks]
  );

  const toggleTaskCompleted = useCallback(
    (id: string) => {
      setTasks((prev) =>
        prev.map((task) =>
          task.id === id ? { ...task, completed: !task.completed } : task
        )
      );
    },
    [setTasks]
  );

  const selectActiveTask = useCallback(
    (id: string | null) => {
      setActiveTaskId((prev) => (prev === id ? null : id));
    },
    [setActiveTaskId]
  );

  const incrementActiveTaskPomodoro = useCallback(() => {
    if (!activeTaskId) {
      return;
    }
    setTasks((prev) =>
      prev.map((task) =>
        task.id === activeTaskId
          ? { ...task, completedPomodoros: task.completedPomodoros + 1 }
          : task
      )
    );
  }, [activeTaskId, setTasks]);

  const clearCompletedTasks = useCallback(() => {
    setTasks((prev) => {
      const remaining = prev.filter((task) => !task.completed);
      if (activeTaskId && !remaining.some((task) => task.id === activeTaskId)) {
        setActiveTaskId(null);
      }
      return remaining;
    });
  }, [activeTaskId, setActiveTaskId, setTasks]);

  const activeTask = tasks.find((task) => task.id === activeTaskId) ?? null;

  return {
    tasks,
    activeTask,
    activeTaskId: activeTask?.id ?? null,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskCompleted,
    selectActiveTask,
    incrementActiveTaskPomodoro,
    clearCompletedTasks,
  };
}
