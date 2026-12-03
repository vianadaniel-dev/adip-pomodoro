import { useState } from 'react';
import { DailyStats } from './components/DailyStats';
import { Header } from './components/Header';
import { ModeSelector } from './components/ModeSelector';
import { SettingsModal } from './components/SettingsModal';
import { TaskList } from './components/TaskList';
import { TimerDisplay } from './components/TimerDisplay';
import { usePomodoro } from './hooks/usePomodoro';
import { useTasks } from './hooks/useTasks';
import { useTheme } from './hooks/useTheme';
import { MODE_META } from './types/pomodoro';
import {
  getNotificationStatus,
  requestNotificationPermission,
  type NotificationStatus,
} from './utils/notifications';

export function App() {
  const { theme, toggleTheme } = useTheme();
  const {
    tasks,
    activeTask,
    activeTaskId,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskCompleted,
    selectActiveTask,
    incrementActiveTaskPomodoro,
    clearCompletedTasks,
  } = useTasks();

  const {
    mode,
    status,
    formattedTime,
    progress,
    completedFocusInCycle,
    settings,
    dailyStats,
    start,
    pause,
    reset,
    skip,
    selectMode,
    updateSettings,
    toggleSound,
  } = usePomodoro({
    onFocusComplete: incrementActiveTaskPomodoro,
  });

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [notificationStatus, setNotificationStatus] =
    useState<NotificationStatus>(() => getNotificationStatus());

  const handleRequestNotifications = async () => {
    const nextStatus = await requestNotificationPermission();
    setNotificationStatus(nextStatus);
  };

  const meta = MODE_META[mode];

  return (
    <div
      className={`relative min-h-screen overflow-x-hidden transition-colors duration-500 ${meta.pageTintClass}`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 top-0 h-[440px] bg-gradient-to-b transition-colors duration-500 ${meta.glowClass}`}
      />

      <div className="relative z-10 flex min-h-screen flex-col">
        <Header
          theme={theme}
          onToggleTheme={toggleTheme}
          soundEnabled={settings.soundEnabled}
          onToggleSound={toggleSound}
          notificationStatus={notificationStatus}
          onRequestNotification={() => void handleRequestNotifications()}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />

        <main className="mx-auto grid w-full max-w-5xl flex-1 grid-cols-1 gap-6 px-4 pb-12 pt-2 sm:px-6 lg:grid-cols-12 lg:items-start">
          <div className="flex flex-col gap-5 lg:col-span-7">
            <div className="flex flex-col items-center rounded-3xl border border-slate-200/80 bg-white/85 px-5 py-7 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/75 sm:px-8 sm:py-9">
              <div className="mb-7 flex w-full justify-center">
                <ModeSelector mode={mode} onSelectMode={selectMode} />
              </div>

              <TimerDisplay
                mode={mode}
                status={status}
                formattedTime={formattedTime}
                progress={progress}
                completedFocusInCycle={completedFocusInCycle}
                longBreakInterval={settings.longBreakInterval}
                activeTask={activeTask}
                onStart={start}
                onPause={pause}
                onReset={reset}
                onSkip={skip}
              />
            </div>

            <DailyStats
              stats={dailyStats}
              completedFocusInCycle={completedFocusInCycle}
              longBreakInterval={settings.longBreakInterval}
            />
          </div>

          <div className="lg:col-span-5">
            <TaskList
              mode={mode}
              tasks={tasks}
              activeTaskId={activeTaskId}
              onAddTask={addTask}
              onUpdateTask={updateTask}
              onDeleteTask={deleteTask}
              onToggleCompleted={toggleTaskCompleted}
              onSelectActiveTask={selectActiveTask}
              onClearCompleted={clearCompletedTasks}
            />
          </div>
        </main>
      </div>

      {isSettingsOpen && (
        <SettingsModal
          settings={settings}
          onSave={updateSettings}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
