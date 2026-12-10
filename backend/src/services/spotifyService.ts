import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { pool } from '../db/pool';
import { AppError } from '../middleware/errorHandler';
import type { SpotifyTokenRecord } from '../types/models';

const SPOTIFY_AUTH_URL = 'https://accounts.spotify.com/authorize';
const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';
const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';

const SPOTIFY_SCOPES = [
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
  'playlist-read-private',
  'user-read-private',
].join(' ');

interface SpotifyOAuthState {
  purpose: 'spotify_oauth';
  userId: string;
  nonce: string;
}

interface SpotifyTokenResponse {
  access_token: string;
  token_type: string;
  scope?: string;
  expires_in: number;
  refresh_token?: string;
}

interface SpotifyProfileResponse {
  id: string;
  display_name?: string | null;
  product?: string | null;
}

interface SpotifyImage {
  url: string;
  width?: number;
  height?: number;
}

interface SpotifyTrackObject {
  id: string;
  name: string;
  uri: string;
  duration_ms: number;
  artists: Array<{ name: string }>;
  album: {
    name: string;
    images: SpotifyImage[];
  };
}

interface SpotifyPlayerResponse {
  is_playing: boolean;
  progress_ms: number | null;
  device?: {
    id: string | null;
    name: string;
    type: string;
    is_active: boolean;
    volume_percent: number | null;
  } | null;
  item?: SpotifyTrackObject | null;
  context?: {
    uri: string;
    type: string;
  } | null;
}

interface SpotifyPlaylistsResponse {
  items: Array<{
    id: string;
    name: string;
    uri: string;
    images: SpotifyImage[] | null;
    tracks: { total: number };
    owner: { display_name?: string | null };
  } | null>;
}

export interface NormalizedPlaybackState {
  connected: boolean;
  isPlaying: boolean;
  hasActiveDevice: boolean;
  deviceName: string | null;
  deviceType: string | null;
  isPremium: boolean;
  product: string | null;
  contextUri: string | null;
  track: {
    id: string;
    name: string;
    artists: string;
    album: string;
    albumArt: string | null;
    durationMs: number;
    progressMs: number;
    uri: string;
  } | null;
}

export interface NormalizedPlaylist {
  id: string;
  name: string;
  uri: string;
  imageUrl: string | null;
  trackCount: number;
  owner: string;
}

function assertSpotifyConfigured(): void {
  if (!env.spotify.isConfigured) {
    throw new AppError(
      503,
      'Spotify aún no está configurado en el servidor. Define SPOTIFY_CLIENT_ID y SPOTIFY_CLIENT_SECRET en el archivo .env.',
      'SPOTIFY_NOT_CONFIGURED'
    );
  }
}

function getBasicAuthHeader(): string {
  const credentials = `${env.spotify.clientId}:${env.spotify.clientSecret}`;
  return `Basic ${Buffer.from(credentials).toString('base64')}`;
}

export function buildSpotifyAuthorizeUrl(userId: string): string {
  assertSpotifyConfigured();

  const statePayload: SpotifyOAuthState = {
    purpose: 'spotify_oauth',
    userId,
    nonce: crypto.randomBytes(16).toString('hex'),
  };

  const stateToken = jwt.sign(statePayload, env.jwtSecret, { expiresIn: '10m' });

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: env.spotify.clientId,
    scope: SPOTIFY_SCOPES,
    redirect_uri: env.spotify.redirectUri,
    state: stateToken,
    show_dialog: 'true',
  });

  return `${SPOTIFY_AUTH_URL}?${params.toString()}`;
}

export function verifySpotifyState(stateToken: string): string {
  try {
    const decoded = jwt.verify(stateToken, env.jwtSecret) as SpotifyOAuthState;
    if (decoded.purpose !== 'spotify_oauth' || !decoded.userId) {
      throw new Error('Invalid state payload');
    }
    return decoded.userId;
  } catch {
    throw new AppError(400, 'Estado de autorización de Spotify inválido o expirado.', 'INVALID_SPOTIFY_STATE');
  }
}

export async function exchangeCodeAndSaveTokens(userId: string, code: string): Promise<void> {
  assertSpotifyConfigured();

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: env.spotify.redirectUri,
  });

  const tokenRes = await fetch(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: getBasicAuthHeader(),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  if (!tokenRes.ok) {
    const detail = await tokenRes.text();
    console.error('[Spotify OAuth] Error al intercambiar código:', tokenRes.status, detail);
    throw new AppError(502, 'No se pudo completar la vinculación con Spotify.', 'SPOTIFY_TOKEN_EXCHANGE_FAILED');
  }

  const tokenData = (await tokenRes.json()) as SpotifyTokenResponse;
  if (!tokenData.access_token || !tokenData.refresh_token) {
    throw new AppError(502, 'Spotify no devolvió credenciales completas.', 'SPOTIFY_TOKEN_EXCHANGE_FAILED');
  }

  let profile: SpotifyProfileResponse | null = null;
  try {
    const meRes = await fetch(`${SPOTIFY_API_BASE}/me`, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (meRes.ok) {
      profile = (await meRes.json()) as SpotifyProfileResponse;
    }
  } catch {
    // Non-blocking: profile info enhances UX but isn't mandatory to store tokens
  }

  const expiresAt = new Date(Date.now() + Math.max(60, tokenData.expires_in) * 1000);

  await pool.query(
    `INSERT INTO spotify_tokens (
      user_id, access_token, refresh_token, token_type, scope, expires_at,
      spotify_user_id, spotify_display_name, spotify_product, updated_at
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
    ON CONFLICT (user_id) DO UPDATE SET
      access_token = EXCLUDED.access_token,
      refresh_token = EXCLUDED.refresh_token,
      token_type = EXCLUDED.token_type,
      scope = EXCLUDED.scope,
      expires_at = EXCLUDED.expires_at,
      spotify_user_id = COALESCE(EXCLUDED.spotify_user_id, spotify_tokens.spotify_user_id),
      spotify_display_name = COALESCE(EXCLUDED.spotify_display_name, spotify_tokens.spotify_display_name),
      spotify_product = COALESCE(EXCLUDED.spotify_product, spotify_tokens.spotify_product),
      updated_at = NOW()`,
    [
      userId,
      tokenData.access_token,
      tokenData.refresh_token,
      tokenData.token_type ?? 'Bearer',
      tokenData.scope ?? SPOTIFY_SCOPES,
      expiresAt,
      profile?.id ?? null,
      profile?.display_name ?? null,
      profile?.product ?? null,
    ]
  );
}

async function getTokenRecord(userId: string): Promise<SpotifyTokenRecord | null> {
  const result = await pool.query<SpotifyTokenRecord>(
    'SELECT * FROM spotify_tokens WHERE user_id = $1',
    [userId]
  );
  return result.rows[0] ?? null;
}

export async function getSpotifyConnectionStatus(userId: string) {
  const record = await getTokenRecord(userId);
  if (!record) {
    return {
      configured: env.spotify.isConfigured,
      connected: false,
      displayName: null as string | null,
      product: null as string | null,
      isPremium: false,
    };
  }

  const product = record.spotify_product ?? null;
  return {
    configured: env.spotify.isConfigured,
    connected: true,
    displayName: record.spotify_display_name ?? record.spotify_user_id ?? 'Spotify',
    product,
    isPremium: product === 'premium',
  };
}

export async function disconnectSpotify(userId: string): Promise<void> {
  await pool.query('DELETE FROM spotify_tokens WHERE user_id = $1', [userId]);
}

async function refreshAccessToken(record: SpotifyTokenRecord): Promise<SpotifyTokenRecord> {
  assertSpotifyConfigured();

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: record.refresh_token,
  });

  const res = await fetch(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: getBasicAuthHeader(),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  if (!res.ok) {
    const detail = await res.text();
    console.error('[Spotify Refresh] Error al refrescar token:', res.status, detail);
    if (res.status === 400 || res.status === 401) {
      await disconnectSpotify(record.user_id);
      throw new AppError(
        401,
        'Tu conexión con Spotify expiró. Vuelve a conectar tu cuenta.',
        'SPOTIFY_AUTH_EXPIRED'
      );
    }
    throw new AppError(502, 'No se pudo renovar el acceso a Spotify.', 'SPOTIFY_REFRESH_FAILED');
  }

  const data = (await res.json()) as SpotifyTokenResponse;
  const nextRefreshToken = data.refresh_token ?? record.refresh_token;
  const expiresAt = new Date(Date.now() + Math.max(60, data.expires_in) * 1000);

  const updated = await pool.query<SpotifyTokenRecord>(
    `UPDATE spotify_tokens
     SET access_token = $2,
         refresh_token = $3,
         scope = COALESCE($4, scope),
         expires_at = $5,
         updated_at = NOW()
     WHERE user_id = $1
     RETURNING *`,
    [record.user_id, data.access_token, nextRefreshToken, data.scope ?? null, expiresAt]
  );

  return updated.rows[0];
}

async function getValidTokenRecord(userId: string): Promise<SpotifyTokenRecord> {
  const record = await getTokenRecord(userId);
  if (!record) {
    throw new AppError(404, 'Tu cuenta de Spotify no está vinculada.', 'SPOTIFY_NOT_CONNECTED');
  }

  const bufferMs = 60_000;
  if (new Date(record.expires_at).getTime() - Date.now() <= bufferMs) {
    return refreshAccessToken(record);
  }

  return record;
}

async function spotifyApiFetch(
  userId: string,
  endpoint: string,
  init: RequestInit = {},
  allowRetry = true
): Promise<{ response: globalThis.Response; record: SpotifyTokenRecord }> {
  let record = await getValidTokenRecord(userId);

  const makeRequest = (accessToken: string) =>
    fetch(`${SPOTIFY_API_BASE}${endpoint}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init.headers ?? {}),
      },
    });

  let response = await makeRequest(record.access_token);

  if (response.status === 401 && allowRetry) {
    record = await refreshAccessToken(record);
    response = await makeRequest(record.access_token);
  }

  return { response, record };
}

async function mapSpotifyControlError(response: globalThis.Response): Promise<never> {
  let reason = '';
  let message = '';
  try {
    const payload = (await response.json()) as {
      error?: { status?: number; message?: string; reason?: string };
    };
    reason = payload.error?.reason ?? '';
    message = payload.error?.message ?? '';
  } catch {
    // Ignore non-JSON body
  }

  if (response.status === 404 || reason === 'NO_ACTIVE_DEVICE') {
    throw new AppError(
      404,
      'No se detectó ningún dispositivo de Spotify activo. Abre Spotify en tu teléfono, escritorio o navegador y reproduce una pista primero.',
      'NO_ACTIVE_DEVICE'
    );
  }

  if (response.status === 403 && (reason === 'PREMIUM_REQUIRED' || message.toLowerCase().includes('premium'))) {
    throw new AppError(
      403,
      'El control remoto de reproducción requiere una cuenta de Spotify Premium. Con una cuenta Free puedes ver qué suena y explorar tus playlists.',
      'PREMIUM_REQUIRED'
    );
  }

  if (response.status === 403) {
    throw new AppError(
      403,
      'Spotify rechazó esta acción en el dispositivo actual (puede requerir cuenta Premium o un dispositivo compatible).',
      'PREMIUM_REQUIRED'
    );
  }

  if (response.status === 429) {
    throw new AppError(
      429,
      'Demasiadas solicitudes a Spotify. Intenta nuevamente en unos segundos.',
      'SPOTIFY_RATE_LIMITED'
    );
  }

  throw new AppError(
    502,
    message || 'No se pudo comunicar con Spotify en este momento.',
    'SPOTIFY_API_ERROR'
  );
}

export async function getPlaybackState(userId: string): Promise<NormalizedPlaybackState> {
  const { response, record } = await spotifyApiFetch(userId, '/me/player');
  const product = record.spotify_product ?? null;
  const isPremium = product === 'premium';

  if (response.status === 204) {
    return {
      connected: true,
      isPlaying: false,
      hasActiveDevice: false,
      deviceName: null,
      deviceType: null,
      isPremium,
      product,
      contextUri: null,
      track: null,
    };
  }

  if (!response.ok) {
    await mapSpotifyControlError(response);
  }

  const data = (await response.json()) as SpotifyPlayerResponse;
  const item = data.item ?? null;
  const albumArt = item?.album?.images?.[1]?.url ?? item?.album?.images?.[0]?.url ?? null;

  return {
    connected: true,
    isPlaying: Boolean(data.is_playing),
    hasActiveDevice: Boolean(data.device?.is_active || data.device?.id),
    deviceName: data.device?.name ?? null,
    deviceType: data.device?.type ?? null,
    isPremium,
    product,
    contextUri: data.context?.uri ?? null,
    track: item
      ? {
          id: item.id,
          name: item.name,
          artists: item.artists.map((a) => a.name).join(', '),
          album: item.album?.name ?? '',
          albumArt,
          durationMs: item.duration_ms ?? 0,
          progressMs: data.progress_ms ?? 0,
          uri: item.uri,
        }
      : null,
  };
}

export async function getUserPlaylists(userId: string): Promise<NormalizedPlaylist[]> {
  const { response } = await spotifyApiFetch(userId, '/me/playlists?limit=25');
  if (!response.ok) {
    await mapSpotifyControlError(response);
  }

  const data = (await response.json()) as SpotifyPlaylistsResponse;
  return (data.items ?? [])
    .filter((item): item is NonNullable<typeof item> => Boolean(item && item.id && item.uri))
    .map((playlist) => ({
      id: playlist.id,
      name: playlist.name,
      uri: playlist.uri,
      imageUrl: playlist.images?.[0]?.url ?? null,
      trackCount: playlist.tracks?.total ?? 0,
      owner: playlist.owner?.display_name ?? 'Spotify',
    }));
}

export async function playPlayback(
  userId: string,
  options: { contextUri?: string; uris?: string[] } = {}
): Promise<void> {
  const payload: Record<string, unknown> = {};
  if (options.contextUri) {
    payload.context_uri = options.contextUri;
  } else if (options.uris && options.uris.length > 0) {
    payload.uris = options.uris;
  }

  const { response } = await spotifyApiFetch(userId, '/me/player/play', {
    method: 'PUT',
    body: Object.keys(payload).length > 0 ? JSON.stringify(payload) : undefined,
  });

  if (!response.ok && response.status !== 204) {
    await mapSpotifyControlError(response);
  }
}

export async function pausePlayback(userId: string): Promise<void> {
  const { response } = await spotifyApiFetch(userId, '/me/player/pause', {
    method: 'PUT',
  });

  if (!response.ok && response.status !== 204) {
    await mapSpotifyControlError(response);
  }
}

export async function nextTrack(userId: string): Promise<void> {
  const { response } = await spotifyApiFetch(userId, '/me/player/next', {
    method: 'POST',
  });

  if (!response.ok && response.status !== 204) {
    await mapSpotifyControlError(response);
  }
}

export async function previousTrack(userId: string): Promise<void> {
  const { response } = await spotifyApiFetch(userId, '/me/player/previous', {
    method: 'POST',
  });

  if (!response.ok && response.status !== 204) {
    await mapSpotifyControlError(response);
  }
}
