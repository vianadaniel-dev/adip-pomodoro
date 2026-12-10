import { useCallback, useEffect, useState } from 'react';
import { ApiError, spotifyApi } from '../services/api';
import type {
  SpotifyConnectionStatus,
  SpotifyPlaybackState,
  SpotifyPlaylist,
} from '../types/pomodoro';

export type SpotifyNoticeType = 'info' | 'warning' | 'error';

export interface SpotifyNotice {
  type: SpotifyNoticeType;
  message: string;
}

function mapSpotifyError(err: unknown): SpotifyNotice {
  if (err instanceof ApiError) {
    if (err.code === 'NO_ACTIVE_DEVICE') {
      return {
        type: 'warning',
        message:
          'No se detectó un dispositivo de Spotify activo. Abre Spotify en tu teléfono, navegador o escritorio e inicia una pista para habilitar el control.',
      };
    }
    if (err.code === 'PREMIUM_REQUIRED') {
      return {
        type: 'warning',
        message:
          'Tu cuenta de Spotify es Free. Puedes ver qué suena y tus playlists, pero el control remoto (Play/Pausa/Siguiente) requiere Spotify Premium.',
      };
    }
    if (err.code === 'SPOTIFY_NOT_CONFIGURED') {
      return {
        type: 'info',
        message:
          'Configura SPOTIFY_CLIENT_ID y SPOTIFY_CLIENT_SECRET en el backend para habilitar la conexión con Spotify.',
      };
    }
    if (err.code === 'SPOTIFY_AUTH_EXPIRED') {
      return {
        type: 'error',
        message: 'Tu sesión de Spotify expiró. Vuelve a conectar tu cuenta.',
      };
    }
    return { type: 'error', message: err.message };
  }

  return {
    type: 'error',
    message: 'No se pudo comunicar con Spotify en este momento.',
  };
}

export function useSpotify(userId: string) {
  const [status, setStatus] = useState<SpotifyConnectionStatus>({
    configured: true,
    connected: false,
    displayName: null,
    product: null,
    isPremium: false,
  });
  const [playback, setPlayback] = useState<SpotifyPlaybackState | null>(null);
  const [playlists, setPlaylists] = useState<SpotifyPlaylist[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isControlling, setIsControlling] = useState(false);
  const [notice, setNotice] = useState<SpotifyNotice | null>(null);

  const refreshPlayback = useCallback(async (silent = false) => {
    try {
      const { playback: nextPlayback } = await spotifyApi.getPlayback();
      setPlayback(nextPlayback);
      if (nextPlayback.product && nextPlayback.product !== 'premium') {
        setNotice({
          type: 'info',
          message:
            'Cuenta Spotify Free detectada: visualización activa. El control remoto de reproducción requiere Spotify Premium.',
        });
      } else if (!nextPlayback.hasActiveDevice && !silent) {
        setNotice({
          type: 'info',
          message:
            'Abre Spotify en alguno de tus dispositivos para controlar la música desde ADIP.',
        });
      }
    } catch (err) {
      if (err instanceof ApiError && err.code === 'SPOTIFY_AUTH_EXPIRED') {
        setStatus((prev) => ({ ...prev, connected: false }));
        setPlayback(null);
      }
      if (!silent) {
        setNotice(mapSpotifyError(err));
      }
    }
  }, []);

  const refreshPlaylists = useCallback(async () => {
    try {
      const { playlists: items } = await spotifyApi.getPlaylists();
      setPlaylists(items);
    } catch {
      // Playlists load lazily without blocking playback display
    }
  }, []);

  const refreshStatus = useCallback(async () => {
    setIsLoading(true);
    try {
      const nextStatus = await spotifyApi.getStatus();
      setStatus(nextStatus);
      if (nextStatus.connected) {
        await Promise.all([refreshPlayback(true), refreshPlaylists()]);
      } else {
        setPlayback(null);
        setPlaylists([]);
      }
    } catch (err) {
      setNotice(mapSpotifyError(err));
    } finally {
      setIsLoading(false);
    }
  }, [refreshPlayback, refreshPlaylists]);

  // Handle redirect query params (?spotify=connected | ?spotify=error)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const spotifyResult = params.get('spotify');
    if (spotifyResult === 'connected') {
      setNotice({
        type: 'info',
        message: 'Spotify conectado correctamente. Listo para acompañar tus bloques de enfoque.',
      });
    } else if (spotifyResult === 'error') {
      const reason = params.get('reason') ?? 'desconocido';
      setNotice({
        type: 'error',
        message: `No se pudo vincular Spotify (${reason}). Intenta nuevamente.`,
      });
    }

    if (spotifyResult) {
      params.delete('spotify');
      params.delete('reason');
      const nextQuery = params.toString();
      const cleanUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', cleanUrl);
    }
  }, []);

  useEffect(() => {
    void refreshStatus();
  }, [userId, refreshStatus]);

  // Gentle polling while connected and tab is visible
  useEffect(() => {
    if (!status.connected) {
      return;
    }

    const poll = () => {
      if (document.visibilityState === 'visible') {
        void refreshPlayback(true);
      }
    };

    const intervalId = window.setInterval(poll, 10_000);
    return () => window.clearInterval(intervalId);
  }, [status.connected, refreshPlayback]);

  const connect = useCallback(async () => {
    setNotice(null);
    try {
      const { url } = await spotifyApi.getAuthorizeUrl();
      window.location.href = url;
    } catch (err) {
      setNotice(mapSpotifyError(err));
    }
  }, []);

  const disconnect = useCallback(async () => {
    setIsControlling(true);
    setNotice(null);
    try {
      await spotifyApi.disconnect();
      setStatus((prev) => ({
        ...prev,
        connected: false,
        displayName: null,
        product: null,
        isPremium: false,
      }));
      setPlayback(null);
      setPlaylists([]);
    } catch (err) {
      setNotice(mapSpotifyError(err));
    } finally {
      setIsControlling(false);
    }
  }, []);

  const runPlaybackCommand = useCallback(
    async (command: () => Promise<unknown>, silentErrors = false) => {
      if (!status.connected) {
        return;
      }
      setIsControlling(true);
      if (!silentErrors) {
        setNotice(null);
      }
      try {
        await command();
        window.setTimeout(() => {
          void refreshPlayback(true);
        }, 450);
      } catch (err) {
        setNotice(mapSpotifyError(err));
      } finally {
        setIsControlling(false);
      }
    },
    [status.connected, refreshPlayback]
  );

  const play = useCallback(
    (contextUri?: string, silentErrors = false) =>
      runPlaybackCommand(
        () => spotifyApi.play(contextUri ? { contextUri } : {}),
        silentErrors
      ),
    [runPlaybackCommand]
  );

  const pause = useCallback(
    (silentErrors = false) =>
      runPlaybackCommand(() => spotifyApi.pause(), silentErrors),
    [runPlaybackCommand]
  );

  const next = useCallback(
    () => runPlaybackCommand(() => spotifyApi.next()),
    [runPlaybackCommand]
  );

  const previous = useCallback(
    () => runPlaybackCommand(() => spotifyApi.previous()),
    [runPlaybackCommand]
  );

  const togglePlayPause = useCallback(() => {
    if (playback?.isPlaying) {
      return pause();
    }
    return play();
  }, [playback?.isPlaying, pause, play]);

  const clearNotice = useCallback(() => setNotice(null), []);

  return {
    status,
    playback,
    playlists,
    isLoading,
    isControlling,
    notice,
    connect,
    disconnect,
    play,
    pause,
    next,
    previous,
    togglePlayPause,
    refreshPlayback,
    clearNotice,
  };
}
