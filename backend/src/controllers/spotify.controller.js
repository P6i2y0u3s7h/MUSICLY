import {
  isSpotifyConfigured,
  searchSpotify,
  getSpotifyTrack,
  getSpotifyArtist,
  getSpotifyAlbum,
  getSpotifyPlaylist,
  getSpotifyNewReleases,
  getSpotifyFeaturedPlaylists,
} from '../services/spotify.service.js';
import { searchAudiusTracks } from '../services/audius.service.js';

export async function handleSpotifySearch(req, res, next) {
  try {
    const q = (req.query.q || '').trim();
    const type = req.query.type || 'track,artist,album,playlist';
    const limit = Number(req.query.limit) || 10;

    if (!q) {
      return res.status(400).json({ error: 'Search query (q) is required.' });
    }

    const [spotifyData, audiusTracks] = await Promise.all([
      isSpotifyConfigured()
        ? searchSpotify(q, type, limit)
        : Promise.resolve({
            provider: 'spotify',
            configured: false,
            tracks: [],
            artists: [],
            albums: [],
            playlists: [],
          }),
      searchAudiusTracks(q, limit).catch(() => []),
    ]);

    return res.status(200).json({
      configured: isSpotifyConfigured(),
      spotify: spotifyData,
      audius: { provider: 'audius', tracks: audiusTracks },
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleGetTrack(req, res, next) {
  try {
    if (!isSpotifyConfigured()) {
      return res.status(503).json({ error: 'Spotify API credentials not configured.' });
    }
    const track = await getSpotifyTrack(req.params.id);
    return res.status(200).json({ track });
  } catch (err) {
    return next(err);
  }
}

export async function handleGetArtist(req, res, next) {
  try {
    if (!isSpotifyConfigured()) {
      return res.status(503).json({ error: 'Spotify API credentials not configured.' });
    }
    const artist = await getSpotifyArtist(req.params.id);
    return res.status(200).json({ artist });
  } catch (err) {
    return next(err);
  }
}

export async function handleGetAlbum(req, res, next) {
  try {
    if (!isSpotifyConfigured()) {
      return res.status(503).json({ error: 'Spotify API credentials not configured.' });
    }
    const album = await getSpotifyAlbum(req.params.id);
    return res.status(200).json({ album });
  } catch (err) {
    return next(err);
  }
}

export async function handleGetPlaylist(req, res, next) {
  try {
    if (!isSpotifyConfigured()) {
      return res.status(503).json({ error: 'Spotify API credentials not configured.' });
    }
    const playlist = await getSpotifyPlaylist(req.params.id);
    return res.status(200).json({ playlist });
  } catch (err) {
    return next(err);
  }
}

export async function handleNewReleases(req, res, next) {
  try {
    if (!isSpotifyConfigured()) {
      return res.status(200).json({ configured: false, albums: [] });
    }
    const albums = await getSpotifyNewReleases(Number(req.query.limit) || 12);
    return res.status(200).json({ configured: true, albums });
  } catch (err) {
    return next(err);
  }
}

export async function handleFeaturedPlaylists(req, res, next) {
  try {
    if (!isSpotifyConfigured()) {
      return res.status(200).json({ configured: false, playlists: [] });
    }
    const playlists = await getSpotifyFeaturedPlaylists(Number(req.query.limit) || 12);
    return res.status(200).json({ configured: true, playlists });
  } catch (err) {
    return next(err);
  }
}
