import { Router } from 'express';
import { env } from '../config/env.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import {
  createSpotifyAuthUrl,
  exchangeSpotifyCode,
  getUserSpotifyStatus,
  getValidUserSpotifyToken,
  disconnectUserSpotify,
} from '../services/spotifyAuth.service.js';
import {
  handleSpotifySearch,
  handleGetTrack,
  handleGetArtist,
  handleGetAlbum,
  handleGetPlaylist,
  handleNewReleases,
  handleFeaturedPlaylists,
} from '../controllers/spotify.controller.js';

const router = Router();

// Public OAuth callback from Spotify Accounts
router.get('/auth/callback', async (req, res) => {
  try {
    const { code, state, error } = req.query;
    if (error || !code || !state) {
      return res.redirect(`${env.clientUrl}/settings?spotify_error=${encodeURIComponent(error || 'access_denied')}`);
    }
    await exchangeSpotifyCode(String(code), String(state));
    return res.redirect(`${env.clientUrl}/settings?spotify=connected`);
  } catch (err) {
    return res.redirect(`${env.clientUrl}/settings?spotify_error=${encodeURIComponent(err.message)}`);
  }
});

// Protected OAuth & Web Playback SDK endpoints
router.get('/auth/url', authMiddleware, (req, res, next) => {
  try {
    const url = createSpotifyAuthUrl(req.user.id);
    return res.status(200).json({ url });
  } catch (err) {
    return next(err);
  }
});

router.get('/auth/status', authMiddleware, (req, res) => {
  return res.status(200).json(getUserSpotifyStatus(req.user.id));
});

router.get('/auth/token', authMiddleware, async (req, res) => {
  const session = await getValidUserSpotifyToken(req.user.id);
  if (!session) {
    return res.status(401).json({ error: 'Spotify account not connected or session expired.' });
  }
  if (!session.isPremium) {
    return res.status(403).json({ error: 'Spotify Premium account is required for Web Playback SDK.' });
  }
  return res.status(200).json({ accessToken: session.accessToken });
});

router.post('/auth/disconnect', authMiddleware, (req, res) => {
  disconnectUserSpotify(req.user.id);
  return res.status(200).json({ disconnected: true });
});

router.put('/player/play', authMiddleware, async (req, res, next) => {
  try {
    const session = await getValidUserSpotifyToken(req.user.id);
    if (!session) return res.status(401).json({ error: 'Spotify not connected.' });
    if (!session.isPremium) return res.status(403).json({ error: 'Spotify Premium required.' });

    const { deviceId, uri } = req.body || {};
    if (!deviceId || !uri) return res.status(400).json({ error: 'deviceId and uri are required.' });

    const playRes = await fetch(
      `https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(deviceId)}`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${session.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ uris: [uri] }),
      }
    );

    if (!playRes.ok && playRes.status !== 204) {
      const errBody = await playRes.json().catch(() => ({}));
      return res.status(playRes.status).json({ error: errBody?.error?.message || 'Spotify playback failed.' });
    }
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
});

// Protected Catalog endpoints
router.get('/search', authMiddleware, handleSpotifySearch);
router.get('/new-releases', authMiddleware, handleNewReleases);
router.get('/featured-playlists', authMiddleware, handleFeaturedPlaylists);
router.get('/tracks/:id', authMiddleware, handleGetTrack);
router.get('/artists/:id', authMiddleware, handleGetArtist);
router.get('/albums/:id', authMiddleware, handleGetAlbum);
router.get('/playlists/:id', authMiddleware, handleGetPlaylist);

export default router;
