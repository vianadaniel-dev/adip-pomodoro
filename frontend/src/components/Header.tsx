import {
  Bell,
  BellOff,
  BellRing,
  LogOut,
  Moon,
  Settings,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ThemeMode, UserProfile } from '../types/pomodoro';
import type { NotificationStatus } from '../utils/notifications';
import { AdipLogo } from './AdipLogo';

interface HeaderProps {
  user: UserProfile;
  theme: ThemeMode;
  onToggleTheme: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  notificationStatus: NotificationStatus;
  onRequestNotification: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}

export function Header({
  user,
  theme,
  onToggleTheme,
  soundEnabled,
  onToggleSound,
  notificationStatus,
  onRequestNotification,
  onOpenSettings,
  onLogout,
}: HeaderProps) {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-5 sm:px-6">
      <div className="flex items-center gap-3">
        <AdipLogo className="h-10 w-10" />
        <div>
          <span className="adip-brand-wordmark block text-lg font-extrabold lowercase tracking-wider">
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
                ? 'border-adip-sage/30 bg-adip-sage/10 text-emerald-700 dark:text-emerald-300'
                : notificationStatus === 'denied'
                  ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600'
                  : 'adip-icon-btn'
            }`}
          >
            {notificationStatus === 'granted' ? (
              <BellRing className="h-4 w-4" />
            ) : notificationStatus === 'denied' ? (
              <BellOff className="h-4 w-4" />
            ) : (
              <Bell className="h-4 w-4" />
            )}
            <span className="hidden lg:inline">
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
          className="adip-icon-btn p-2.5"
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4" />
          ) : (
            <VolumeX className="h-4 w-4 opacity-50" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={
            theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
          }
          title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
          className="adip-icon-btn p-2.5"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-adip-terracotta" />
          ) : (
            <Moon className="h-4 w-4 text-adip-indigo-ring" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Abrir configuración"
          title="Configuración"
          className="adip-icon-btn inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium"
        >
          <Settings className="h-4 w-4" />
          <span className="hidden sm:inline">Ajustes</span>
        </button>

        <div className="hidden items-center gap-2 rounded-xl border border-slate-200/80 bg-white/70 px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-900/70 md:flex">
          <span className="max-w-[120px] truncate font-semibold text-slate-700 dark:text-slate-200">
            {user.displayName}
          </span>
        </div>

        <button
          type="button"
          onClick={onLogout}
          aria-label="Cerrar sesión"
          title={`Cerrar sesión (${user.email})`}
          className="adip-icon-btn p-2.5 hover:text-rose-600 dark:hover:text-rose-400"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
