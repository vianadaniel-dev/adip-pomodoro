import { useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Disc3,
  Link2Off,
  ListMusic,
  Loader2,
  Music2,
  Pause,
  Play,
  RefreshCw,
  SkipBack,
  SkipForward,
  Sparkles,
  X,
} from 'lucide-react';
import type { SpotifyNotice } from '../hooks/useSpotify';
import type {
  SpotifyConnectionStatus,
  SpotifyPlaybackState,
  SpotifyPlaylist,
} from '../types/pomodoro';

interface SpotifyPlayerProps {
  status: SpotifyConnectionStatus;
  playback: SpotifyPlaybackState | null;
  playlists: SpotifyPlaylist[];
  isLoading: boolean;
  isControlling: boolean;
  notice: SpotifyNotice | null;
  autoSyncEnabled: boolean;
  onConnect: () => Promise<void>;
  onDisconnect: () => Promise<void>;
  onTogglePlayPause: () => Promise<void>;
  onNext: () => Promise<void>;
  onPrevious: () => Promise<void>;
  onSelectPlaylist: (contextUri: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  onToggleAutoSync: () => void;
  onDismissNotice: () => void;
}

export function SpotifyPlayer({
  status,
  playback,
  playlists,
  isLoading,
  isControlling,
  notice,
  autoSyncEnabled,
  onConnect,
  onDisconnect,
  onTogglePlayPause,
  onNext,
  onPrevious,
  onSelectPlaylist,
  onRefresh,
  onToggleAutoSync,
  onDismissNotice,
}: SpotifyPlayerProps) {
  const [showPlaylists, setShowPlaylists] = useState(false);

  const track = playback?.track ?? null;
  const isPlaying = Boolean(playback?.isPlaying);
  const isFreeAccount =
    status.connected &&
    Boolean(playback?.product ?? status.product) &&
    (playback?.product ?? status.product) !== 'premium';

  if (isLoading) {
    return (
      <section aria-label="Reproductor Spotify" className="adip-spotify-card p-4">
        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin text-adip-terracotta" />
          <span>Comprobando conexión con Spotify...</span>
        </div>
      </section>
    );
  }

  if (!status.connected) {
    return (
      <section aria-label="Conexión con Spotify" className="adip-spotify-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="adip-spotify-cover-fallback flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-sm">
              <Music2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-sans text-sm font-bold text-slate-900 dark:text-white">
                Música de enfoque
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                Controla Spotify sin salir de tu sesión Pomodoro
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void onConnect()}
            className="adip-spotify-connect-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold shadow-sm"
          >
            <Disc3 className="h-4 w-4" />
            Conectar Spotify
          </button>
        </div>

        {notice && (
          <div className="adip-spotify-notice mt-3 flex items-start justify-between gap-2 px-3 py-2 text-xs">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{notice.message}</span>
            </div>
            <button
              type="button"
              onClick={onDismissNotice}
              aria-label="Cerrar aviso"
              className="shrink-0 opacity-70 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </section>
    );
  }

  return (
    <section aria-label="Mini-reproductor Spotify" className="adip-spotify-card">
      <div className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {track?.albumArt ? (
              <img
                src={track.albumArt}
                alt={`Carátula de ${track.album}`}
                className="h-12 w-12 shrink-0 rounded-xl object-cover shadow-sm"
              />
            ) : (
              <div className="adip-spotify-cover-fallback flex h-12 w-12 shrink-0 items-center justify-center rounded-xl shadow-sm">
                <Disc3 className={`h-5 w-5 ${isPlaying ? 'animate-spin' : ''}`} />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="truncate font-sans text-sm font-bold text-slate-900 dark:text-white">
                  {track ? track.name : 'Sin reproducción activa'}
                </p>
              </div>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {track
                  ? track.artists
                  : playback?.deviceName
                    ? `Dispositivo listo: ${playback.deviceName}`
                    : `Conectado como ${status.displayName ?? 'Spotify'}`}
              </p>
              {playback?.deviceName && track && (
                <p className="mt-0.5 truncate text-[11px] text-slate-400 dark:text-slate-500">
                  En {playback.deviceName}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              disabled={isControlling}
              onClick={() => void onPrevious()}
              aria-label="Canción anterior"
              title="Anterior"
              className="adip-icon-btn rounded-xl p-2 disabled:opacity-50"
            >
              <SkipBack className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={isControlling}
              onClick={() => void onTogglePlayPause()}
              aria-label={isPlaying ? 'Pausar Spotify' : 'Reproducir en Spotify'}
              title={isPlaying ? 'Pausar' : 'Reproducir'}
              className="adip-spotify-play-btn flex h-9 w-9 items-center justify-center rounded-xl shadow-sm disabled:opacity-50"
            >
              {isControlling ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 fill-current" />
              )}
            </button>

            <button
              type="button"
              disabled={isControlling}
              onClick={() => void onNext()}
              aria-label="Siguiente canción"
              title="Siguiente"
              className="adip-icon-btn rounded-xl p-2 disabled:opacity-50"
            >
              <SkipForward className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowPlaylists((prev) => !prev)}
              className="adip-icon-btn inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
            >
              <ListMusic className="h-3.5 w-3.5" />
              <span>Playlists ({playlists.length})</span>
              {showPlaylists ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleAutoSync}
              title="Reproducir automáticamente al iniciar Enfoque y pausar al entrar en Descansos"
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                autoSyncEnabled
                  ? 'adip-spotify-sync-pill-on'
                  : 'adip-icon-btn'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Auto enfoque: {autoSyncEnabled ? 'Sí' : 'No'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void onRefresh()}
              aria-label="Actualizar estado de Spotify"
              title="Actualizar reproducción"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void onDisconnect()}
              aria-label="Desconectar Spotify"
              title="Desvincular Spotify"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
            >
              <Link2Off className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {(notice || isFreeAccount) && (
          <div className="adip-spotify-notice mt-3 flex items-start justify-between gap-2 px-3 py-2 text-xs">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                {notice?.message ??
                  'Cuenta Spotify Free: puedes ver qué suena y explorar playlists; el control remoto requiere Spotify Premium.'}
              </span>
            </div>
            {notice && (
              <button
                type="button"
                onClick={onDismissNotice}
                aria-label="Cerrar aviso"
                className="shrink-0 opacity-70 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {showPlaylists && (
        <div className="max-h-56 overflow-y-auto border-t border-slate-200/70 px-3 py-2.5 dark:border-slate-800">
          {playlists.length === 0 ? (
            <p className="py-3 text-center text-xs text-slate-400 dark:text-slate-500">
              No se encontraron playlists en tu cuenta de Spotify.
            </p>
          ) : (
            <ul className="space-y-1">
              {playlists.map((playlist) => {
                const isCurrentContext = playback?.contextUri === playlist.uri;
                return (
                  <li key={playlist.id}>
                    <button
                      type="button"
                      disabled={isControlling}
                      onClick={() => {
                        void onSelectPlaylist(playlist.uri);
                        setShowPlaylists(false);
                      }}
                      className={`adip-spotify-playlist-item flex w-full items-center gap-2.5 px-2.5 py-2 text-left disabled:opacity-50 ${
                        isCurrentContext ? 'adip-spotify-playlist-item-active' : ''
                      }`}
                    >
                      {playlist.imageUrl ? (
                        <img
                          src={playlist.imageUrl}
                          alt={playlist.name}
                          className="h-8 w-8 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="adip-spotify-cover-fallback flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                          <ListMusic className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {playlist.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {playlist.trackCount} canciones · {playlist.owner}
                        </p>
                      </div>
                      <Play className="adip-accent-text h-3.5 w-3.5 shrink-0" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
