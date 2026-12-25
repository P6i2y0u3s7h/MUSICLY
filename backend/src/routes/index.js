import { Router } from 'express';
import healthRoutes from './health.routes.js';
import tracksRoutes from './tracks.routes.js';
import albumsRoutes from './albums.routes.js';
import artistsRoutes from './artists.routes.js';
import playlistsRoutes from './playlists.routes.js';
import storageRoutes from './storage.routes.js';
import userRoutes from './user.routes.js';
import searchRoutes from './search.routes.js';
import spotifyRoutes from './spotify.routes.js';
import audiusRoutes from './audius.routes.js';
import recommendationsRoutes from './recommendations.routes.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = Router();

// Public health check for hosting platform probes
router.use('/health', healthRoutes);

// All music, playlist, user, storage, search, and AI endpoints require authentication
router.use('/tracks', authMiddleware, tracksRoutes);
router.use('/albums', authMiddleware, albumsRoutes);
router.use('/artists', authMiddleware, artistsRoutes);
router.use('/playlists', authMiddleware, playlistsRoutes);
router.use('/storage', authMiddleware, storageRoutes);
router.use('/users', authMiddleware, userRoutes);
router.use('/search', authMiddleware, searchRoutes);
// Spotify routes handle authMiddleware per-route so /auth/callback can receive Spotify OAuth redirects
router.use('/spotify', spotifyRoutes);
router.use('/audius', authMiddleware, audiusRoutes);
router.use('/recommendations', authMiddleware, recommendationsRoutes);

export default router;
