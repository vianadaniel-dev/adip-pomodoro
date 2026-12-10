import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { ApiError, authApi, getStoredToken, setStoredToken } from '../services/api';
import type { PomodoroSettings, UserProfile } from '../types/pomodoro';

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName?: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  updateUserSettings: (nextSettings: PomodoroSettings) => Promise<PomodoroSettings>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const { user: profile } = await authApi.me();
      setUser(profile);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setStoredToken(null);
      }
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const { token, user: profile } = await authApi.login({ email, password });
    setStoredToken(token);
    setUser(profile);
  }, []);

  const register = useCallback(
    async (email: string, password: string, displayName?: string) => {
      const { token, user: profile } = await authApi.register({
        email,
        password,
        displayName: displayName?.trim() || undefined,
      });
      setStoredToken(token);
      setUser(profile);
    },
    []
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
  }, []);

  const updateUserSettings = useCallback(async (nextSettings: PomodoroSettings) => {
    const { settings } = await authApi.updateSettings(nextSettings);
    setUser((prev) => (prev ? { ...prev, settings } : prev));
    return settings;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
        logout,
        refreshUser,
        updateUserSettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider.');
  }
  return ctx;
}
