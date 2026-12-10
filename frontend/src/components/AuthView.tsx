import { useState, type FormEvent } from 'react';
import { ArrowRight, Loader2, Lock, Mail, Moon, Sun, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';
import type { ThemeMode } from '../types/pomodoro';
import { AdipLogo } from './AdipLogo';

interface AuthViewProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

type AuthTab = 'login' | 'register';

export function AuthView({ theme, onToggleTheme }: AuthViewProps) {
  const { login, register } = useAuth();
  const [tab, setTab] = useState<AuthTab>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const switchTab = (nextTab: AuthTab) => {
    setTab(nextTab);
    setError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Completa tu correo electrónico y contraseña.');
      return;
    }

    if (tab === 'register') {
      if (password.length < 8) {
        setError('La contraseña debe tener al menos 8 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Las contraseñas no coinciden.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (tab === 'login') {
        await login(email.trim(), password);
      } else {
        await register(email.trim(), password, displayName.trim() || undefined);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('No se pudo procesar tu solicitud. Intenta nuevamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div data-mode="focus" className="adip-auth-page">
      <div aria-hidden="true" className="adip-ambient-glow" />

      <div className="fixed right-4 top-4 z-20 sm:right-6 sm:top-6">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          className="adip-icon-btn p-2.5"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-adip-terracotta" />
          ) : (
            <Moon className="h-4 w-4 text-adip-indigo-ring" />
          )}
        </button>
      </div>

      <main className="adip-auth-card">
        <div className="mb-6 flex flex-col items-center text-center">
          <AdipLogo className="mb-3 h-14 w-14" />
          <h1 className="adip-brand-wordmark text-2xl font-extrabold lowercase tracking-wider">
            adip
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tu ritmo. Tu enfoque. Tu productividad.
          </p>
        </div>

        <div className="adip-auth-tabs mb-6" role="tablist" aria-label="Acceso de cuenta">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            onClick={() => switchTab('login')}
            className={`adip-auth-tab ${tab === 'login' ? 'adip-auth-tab-active' : ''}`}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'register'}
            onClick={() => switchTab('register')}
            className={`adip-auth-tab ${tab === 'register' ? 'adip-auth-tab-active' : ''}`}
          >
            Crear cuenta
          </button>
        </div>

        {error && (
          <div role="alert" className="adip-auth-error mb-4">
            {error}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {tab === 'register' && (
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Nombre (opcional)
              </span>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Tu nombre"
                  autoComplete="name"
                  maxLength={80}
                  className="adip-input w-full rounded-xl py-2.5 pl-10 pr-3.5 text-sm"
                />
              </div>
            </label>
          )}

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Correo electrónico
            </span>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                autoComplete="email"
                className="adip-input w-full rounded-xl py-2.5 pl-10 pr-3.5 text-sm"
              />
            </div>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Contraseña
            </span>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                minLength={tab === 'register' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={tab === 'register' ? 'Mínimo 8 caracteres' : 'Tu contraseña'}
                autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
                className="adip-input w-full rounded-xl py-2.5 pl-10 pr-3.5 text-sm"
              />
            </div>
          </label>

          {tab === 'register' && (
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Confirmar contraseña
              </span>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repite tu contraseña"
                  autoComplete="new-password"
                  className="adip-input w-full rounded-xl py-2.5 pl-10 pr-3.5 text-sm"
                />
              </div>
            </label>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="adip-primary-brand-btn mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold shadow-md disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {tab === 'login' ? 'Ingresando...' : 'Creando cuenta...'}
              </>
            ) : (
              <>
                {tab === 'login' ? 'Entrar a mi espacio' : 'Comenzar con ADIP'}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
          Tus tareas, ciclos Pomodoro y conexión con Spotify se guardan de forma privada en tu cuenta.
        </p>
      </main>
    </div>
  );
}
