import type {
  DailyStats,
  PomodoroMode,
  PomodoroSettings,
  SpotifyConnectionStatus,
  SpotifyPlaybackState,
  SpotifyPlaylist,
  TaskItem,
  UserProfile,
} from '../types/pomodoro';

const RAW_API_URL = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');
const TOKEN_STORAGE_KEY = 'adip-auth-token';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, message: string, code = 'API_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

function buildUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${RAW_API_URL}${normalizedPath}`;
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  let response: Response;
  try {
    response = await fetch(buildUrl(path), {
      ...init,
      headers: {
        ...headers,
        ...(init.headers as Record<string, string> | undefined),
      },
    });
  } catch {
    throw new ApiError(
      0,
      'No se pudo conectar con el servidor de ADIP. Verifica tu conexión o que el backend esté activo.',
      'NETWORK_ERROR'
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const errPayload = data as { error?: string; code?: string } | null;
    throw new ApiError(
      response.status,
      errPayload?.error ?? 'Ocurrió un error al procesar la solicitud.',
      errPayload?.code ?? 'API_ERROR'
    );
  }

  return data as T;
}

export const authApi = {
  register(payload: { email: string; password: string; displayName?: string }) {
    return apiRequest<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  login(payload: { email: string; password: string }) {
    return apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  me() {
    return apiRequest<{ user: UserProfile }>('/api/auth/me');
  },
  updateSettings(settings: Partial<PomodoroSettings>) {
    return apiRequest<{ settings: PomodoroSettings }>('/api/auth/settings', {
      method: 'PATCH',
      body: JSON.stringify(settings),
    });
  },
};

export const tasksApi = {
  list() {
    return apiRequest<{ tasks: TaskItem[] }>('/api/tasks');
  },
  create(title: string, estimatedPomodoros: number) {
    return apiRequest<{ task: TaskItem }>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify({ title, estimatedPomodoros }),
    });
  },
  update(
    id: string,
    updates: Partial<
      Pick<TaskItem, 'title' | 'estimatedPomodoros' | 'completed' | 'isActive'>
    >
  ) {
    return apiRequest<{ task: TaskItem }>(`/api/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },
  remove(id: string) {
    return apiRequest<void>(`/api/tasks/${id}`, { method: 'DELETE' });
  },
  clearCompleted() {
    return apiRequest<{ deletedCount: number }>('/api/tasks/completed', {
      method: 'DELETE',
    });
  },
};

export const sessionsApi = {
  getTodayStats() {
    const tzOffsetMinutes = new Date().getTimezoneOffset();
    return apiRequest<{ stats: DailyStats }>(
      `/api/sessions/stats/today?tzOffsetMinutes=${encodeURIComponent(String(tzOffsetMinutes))}`
    );
  },
  recordSession(payload: {
    mode: PomodoroMode;
    durationMinutes: number;
    taskId?: string | null;
  }) {
    return apiRequest<{
      stats: DailyStats;
      updatedTask: TaskItem | null;
    }>('/api/sessions', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        tzOffsetMinutes: new Date().getTimezoneOffset(),
      }),
    });
  },
};

export const spotifyApi = {
  getStatus() {
    return apiRequest<SpotifyConnectionStatus>('/api/spotify/status');
  },
  getAuthorizeUrl() {
    return apiRequest<{ url: string }>('/api/spotify/authorize');
  },
  disconnect() {
    return apiRequest<void>('/api/spotify/disconnect', { method: 'DELETE' });
  },
  getPlayback() {
    return apiRequest<{ playback: SpotifyPlaybackState }>('/api/spotify/playback');
  },
  getPlaylists() {
    return apiRequest<{ playlists: SpotifyPlaylist[] }>('/api/spotify/playlists');
  },
  play(options: { contextUri?: string; uris?: string[] } = {}) {
    return apiRequest<{ ok: boolean }>('/api/spotify/play', {
      method: 'PUT',
      body: JSON.stringify(options),
    });
  },
  pause() {
    return apiRequest<{ ok: boolean }>('/api/spotify/pause', {
      method: 'PUT',
    });
  },
  next() {
    return apiRequest<{ ok: boolean }>('/api/spotify/next', {
      method: 'POST',
    });
  },
  previous() {
    return apiRequest<{ ok: boolean }>('/api/spotify/previous', {
      method: 'POST',
    });
  },
};
