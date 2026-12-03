import {
  Bell,
  BellOff,
  BellRing,
  Moon,
  Settings,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ThemeMode } from '../types/pomodoro';
import type { NotificationStatus } from '../utils/notifications';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  notificationStatus: NotificationStatus;
  onRequestNotification: () => void;
  onOpenSettings: () => void;
}

export function Header({
  theme,
  onToggleTheme,
  soundEnabled,
  onToggleSound,
  notificationStatus,
  onRequestNotification,
  onOpenSettings,
}: HeaderProps) {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
      <div className="flex items-center gap-3">
        <img
          src="/favicon.svg"
          alt="ADIP Logo"
          className="h-10 w-10 rounded-xl shadow-sm"
        />
        <div>
          <span className="block font-sans text-lg font-extrabold lowercase tracking-wider text-slate-900 dark:text-white">
            adip
          </span>
          <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
            Tu ritmo. Tu enfoque. Tu productividad.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {notificationStatus !== 'unsupported' && (
          <button
            type="button"
            onClick={onRequestNotification}
            disabled={notificationStatus === 'denied'}
            title={
              notificationStatus === 'granted'
                ? 'Notificaciones del navegador activas'
                : notificationStatus === 'denied'
                  ? 'Notificaciones bloqueadas en el navegador'
                  : 'Activar notificaciones de escritorio'
            }
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
              notificationStatus === 'granted'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : notificationStatus === 'denied'
                  ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600'
                  : 'border-slate-200 bg-white/80 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            {notificationStatus === 'granted' ? (
              <BellRing className="h-4 w-4" />
            ) : notificationStatus === 'denied' ? (
              <BellOff className="h-4 w-4" />
            ) : (
              <Bell className="h-4 w-4" />
            )}
            <span className="hidden md:inline">
              {notificationStatus === 'granted'
                ? 'Avisos activos'
                : notificationStatus === 'denied'
                  ? 'Bloqueado'
                  : 'Activar avisos'}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Silenciar alertas' : 'Activar sonido'}
          title={soundEnabled ? 'Sonido activado' : 'Silenciado'}
          className="rounded-xl border border-slate-200 bg-white/80 p-2.5 text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4" />
          ) : (
            <VolumeX className="h-4 w-4 text-slate-400" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={
            theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
          }
          title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
          className="rounded-xl border border-slate-200 bg-white/80 p-2.5 text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 text-indigo-700" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Abrir configuración"
          title="Configuración"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Settings className="h-4 w-4" />
          <span className="hidden sm:inline">Ajustes</span>
        </button>
      </div>
    </header>
  );
}
