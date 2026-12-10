import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AdipLogo } from './components/AdipLogo';
import { AuthView } from './components/AuthView';
import { DailyStats } from './components/DailyStats';
import { Header } from './components/Header';
import { ModeSelector } from './components/ModeSelector';
import { SettingsModal } from './components/SettingsModal';
import { SpotifyPlayer } from './components/SpotifyPlayer';
import { TaskList } from './components/TaskList';
import { TimerDisplay } from './components/TimerDisplay';
import { AuthProvider, useAuth } from './context/AuthContext';
import { usePomodoro } from './hooks/usePomodoro';
import { useSpotify } from './hooks/useSpotify';
import { useTasks } from './hooks/useTasks';
import { useTheme } from './hooks/useTheme';
import type { ThemeMode, UserProfile } from './types/pomodoro';
import {
  getNotificationStatus,
  requestNotificationPermission,
  type NotificationStatus,
} from './utils/notifications';

interface WorkspaceProps {
  user: UserProfile;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onLogout: () => void;
  onPersistSettings: AuthPersistFn;
}

type AuthPersistFn = ReturnType<typeof useAuth>['updateUserSettings'];

function AuthenticatedWorkspace({
  user,
  theme,
  onToggleTheme,
  onLogout,
  onPersistSettings,
}: WorkspaceProps) {
  const {
    tasks,
    activeTask,
    activeTaskId,
    isLoading: tasksLoading,
    error: tasksError,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskCompleted,
    selectActiveTask,
    applyServerTaskUpdate,
    clearCompletedTasks,
  } = useTasks(user.id);

  const spotify = useSpotify(user.id);
  const spotifyConnected = spotify.status.connected;
  const spotifyPlay = spotify.play;
  const spotifyPause = spotify.pause;
  const autoSyncEnabledRef = useRef(user.settings.spotifyAutoSync);

  const handleFocusStarted = useCallback(() => {
    if (autoSyncEnabledRef.current && spotifyConnected) {
      void spotifyPlay(undefined, true);
    }
  }, [spotifyConnected, spotifyPlay]);

  const handleBreakEntered = useCallback(() => {
    if (autoSyncEnabledRef.current && spotifyConnected) {
      void spotifyPause(true);
    }
  }, [spotifyConnected, spotifyPause]);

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
    toggleSpotifyAutoSync,
  } = usePomodoro({
    initialSettings: user.settings,
    activeTaskId,
    onPersistSettings,
    onTaskUpdated: applyServerTaskUpdate,
    onFocusStarted: handleFocusStarted,
    onBreakEntered: handleBreakEntered,
  });

  useEffect(() => {
    autoSyncEnabledRef.current = settings.spotifyAutoSync;
  }, [settings.spotifyAutoSync]);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [notificationStatus, setNotificationStatus] =
    useState<NotificationStatus>(() => getNotificationStatus());

  const handleRequestNotifications = async () => {
    const nextStatus = await requestNotificationPermission();
    setNotificationStatus(nextStatus);
  };

  return (
    <div data-mode={mode} className="adip-shell">
      <div aria-hidden="true" className="adip-ambient-glow" />

      <div className="relative z-10 flex min-h-screen flex-col">
        <Header
          user={user}
          theme={theme}
          onToggleTheme={onToggleTheme}
          soundEnabled={settings.soundEnabled}
          onToggleSound={toggleSound}
          notificationStatus={notificationStatus}
          onRequestNotification={() => void handleRequestNotifications()}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onLogout={onLogout}
        />

        <main className="mx-auto grid w-full max-w-5xl flex-1 grid-cols-1 gap-6 px-4 pb-12 pt-2 sm:px-6 lg:grid-cols-12 lg:items-start">
          <div className="flex flex-col gap-5 lg:col-span-7">
            <div className="adip-card flex flex-col items-center px-5 py-7 sm:px-8 sm:py-9">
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

            <SpotifyPlayer
              status={spotify.status}
              playback={spotify.playback}
              playlists={spotify.playlists}
              isLoading={spotify.isLoading}
              isControlling={spotify.isControlling}
              notice={spotify.notice}
              autoSyncEnabled={settings.spotifyAutoSync}
              onConnect={spotify.connect}
              onDisconnect={spotify.disconnect}
              onTogglePlayPause={spotify.togglePlayPause}
              onNext={spotify.next}
              onPrevious={spotify.previous}
              onSelectPlaylist={(uri) => spotify.play(uri)}
              onRefresh={() => spotify.refreshPlayback(false)}
              onToggleAutoSync={toggleSpotifyAutoSync}
              onDismissNotice={spotify.clearNotice}
            />

            <DailyStats
              stats={dailyStats}
              completedFocusInCycle={completedFocusInCycle}
              longBreakInterval={settings.longBreakInterval}
            />
          </div>

          <div className="lg:col-span-5">
            <TaskList
              tasks={tasks}
              activeTaskId={activeTaskId}
              isLoading={tasksLoading}
              error={tasksError}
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

function AppContent() {
  const { theme, toggleTheme } = useTheme();
  const { user, isLoading, logout, updateUserSettings } = useAuth();

  if (isLoading) {
    return (
      <div data-mode="focus" className="adip-auth-page">
        <div className="flex flex-col items-center gap-3">
          <AdipLogo className="h-12 w-12" />
          <div className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-adip-terracotta" />
            <span>Cargando tu espacio ADIP...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthView theme={theme} onToggleTheme={toggleTheme} />;
  }

  return (
    <AuthenticatedWorkspace
      key={user.id}
      user={user}
      theme={theme}
      onToggleTheme={toggleTheme}
      onLogout={logout}
      onPersistSettings={updateUserSettings}
    />
  );
}

export function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
