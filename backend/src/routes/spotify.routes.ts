import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import { requireAuth } from '../middleware/auth';
import {
  buildSpotifyAuthorizeUrl,
  disconnectSpotify,
  exchangeCodeAndSaveTokens,
  getPlaybackState,
  getSpotifyConnectionStatus,
  getUserPlaylists,
  nextTrack,
  pausePlayback,
  playPlayback,
  previousTrack,
  verifySpotifyState,
} from '../services/spotifyService';
import type { AuthenticatedRequest } from '../types/models';

const playBodySchema = z.object({
  contextUri: z.string().min(1).optional(),
  uris: z.array(z.string().min(1)).optional(),
});

export const spotifyRouter = Router();

// Public OAuth callback called by Spotify redirect
spotifyRouter.get('/callback', async (req: Request, res: Response) => {
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  const spotifyError = typeof req.query.error === 'string' ? req.query.error : '';

  const redirectBase = env.frontendUrl;

  if (spotifyError) {
    res.redirect(`${redirectBase}/?spotify=error&reason=${encodeURIComponent(spotifyError)}`);
    return;
  }

  if (!code || !state) {
    res.redirect(`${redirectBase}/?spotify=error&reason=missing_params`);
    return;
  }

  try {
    const userId = verifySpotifyState(state);
    await exchangeCodeAndSaveTokens(userId, code);
    res.redirect(`${redirectBase}/?spotify=connected`);
  } catch (err) {
    console.error('[Spotify Callback Error]', err);
    res.redirect(`${redirectBase}/?spotify=error&reason=auth_failed`);
  }
});

// All remaining Spotify endpoints require authenticated ADIP user
spotifyRouter.use(requireAuth);

spotifyRouter.get(
  '/status',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const status = await getSpotifyConnectionStatus(req.user!.id);
      res.json(status);
    } catch (err) {
      next(err);
    }
  }
);

spotifyRouter.get(
  '/authorize',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const url = buildSpotifyAuthorizeUrl(req.user!.id);
      res.json({ url });
    } catch (err) {
      next(err);
    }
  }
);

spotifyRouter.delete(
  '/disconnect',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      await disconnectSpotify(req.user!.id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }
);

spotifyRouter.get(
  '/playback',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const playback = await getPlaybackState(req.user!.id);
      res.json({ playback });
    } catch (err) {
      next(err);
    }
  }
);

spotifyRouter.get(
  '/playlists',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const playlists = await getUserPlaylists(req.user!.id);
      res.json({ playlists });
    } catch (err) {
      next(err);
    }
  }
);

spotifyRouter.put(
  '/play',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const parsed = playBodySchema.parse(req.body ?? {});
      await playPlayback(req.user!.id, parsed);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

spotifyRouter.put(
  '/pause',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      await pausePlayback(req.user!.id);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

spotifyRouter.post(
  '/next',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      await nextTrack(req.user!.id);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

spotifyRouter.post(
  '/previous',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      await previousTrack(req.user!.id);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);
