import { env } from '../config/env.js';

const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';
const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';

let cachedToken = null;
let tokenExpiresAt = 0;

export function isSpotifyConfigured() {
  return Boolean(env.spotifyClientId && env.spotifyClientSecret);
}

/**
 * Obtains and caches a Spotify Client Credentials access token.
 */
export async function getSpotifyAccessToken(forceRefresh = false) {
  if (!isSpotifyConfigured()) {
    const err = new Error('Spotify API credentials (SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET) are not configured.');
    err.statusCode = 503;
    throw err;
  }

  if (!forceRefresh && cachedToken && Date.now() < tokenExpiresAt - 60_000) {
    return cachedToken;
  }

  const credentials = Buffer.from(
    `${env.spotifyClientId}:${env.spotifyClientSecret}`
  ).toString('base64');

  const res = await fetch(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const err = new Error(`Spotify token request failed (${res.status}): ${text}`);
    err.statusCode = res.status;
    throw err;
  }

  const data = await res.json();
  cachedToken = data.access_token;
  tokenExpiresAt = Date.now() + (data.expires_in || 3600) * 1000;
  return cachedToken;
}

/**
 * Performs an authenticated GET request to Spotify Web API with 401 retry and 429 rate-limit handling.
 */
async function spotifyFetch(path, retryOnAuth = true) {
  const token = await getSpotifyAccessToken();
  const res = await fetch(`${SPOTIFY_API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401 && retryOnAuth) {
    cachedToken = null;
    tokenExpiresAt = 0;
    await getSpotifyAccessToken(true);
    return spotifyFetch(path, false);
  }

  if (res.status === 429) {
    const retryAfter = res.headers.get('Retry-After') || '5';
    const err = new Error(`Spotify API rate limit reached. Retry after ${retryAfter}s.`);
    err.statusCode = 429;
    throw err;
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body?.error?.message || `Spotify API error (${res.status})`);
    err.statusCode = res.status;
    throw err;
  }

  return res.json();
}

function mapTrack(t) {
  if (!t) return null;
  return {
    id: `sp-track-${t.id}`,
    externalId: t.id,
    provider: 'spotify',
    title: t.name,
    artist: (t.artists || []).map((a) => a.name).join(', ') || 'Unknown Artist',
    artistId: t.artists?.[0]?.id ? `sp-artist-${t.artists[0].id}` : '',
    album: t.album?.name || '',
    albumId: t.album?.id ? `sp-album-${t.album.id}` : '',
    releaseDate: t.album?.release_date || '',
    duration: Math.round((t.duration_ms || 0) / 1000),
    imageUrl: t.album?.images?.[0]?.url || '',
    externalUrl: t.external_urls?.spotify || '',
    playable: false,
    popularity: t.popularity ?? 0,
  };
}

function mapArtist(a) {
  if (!a) return null;
  return {
    id: `sp-artist-${a.id}`,
    externalId: a.id,
    provider: 'spotify',
    name: a.name,
    genre: (a.genres || []).slice(0, 2).join(', ') || 'Artist',
    followers: a.followers?.total ?? 0,
    popularity: a.popularity ?? 0,
    imageUrl: a.images?.[0]?.url || '',
    externalUrl: a.external_urls?.spotify || '',
  };
}

function mapAlbum(al) {
  if (!al) return null;
  return {
    id: `sp-album-${al.id}`,
    externalId: al.id,
    provider: 'spotify',
    title: al.name,
    artist: (al.artists || []).map((a) => a.name).join(', ') || 'Unknown Artist',
    artistId: al.artists?.[0]?.id ? `sp-artist-${al.artists[0].id}` : '',
    releaseDate: al.release_date || '',
    year: al.release_date ? Number(al.release_date.slice(0, 4)) : 2026,
    type: al.album_type ? al.album_type.charAt(0).toUpperCase() + al.album_type.slice(1) : 'Album',
    totalTracks: al.total_tracks ?? 0,
    imageUrl: al.images?.[0]?.url || '',
    externalUrl: al.external_urls?.spotify || '',
  };
}

function mapPlaylist(p) {
  if (!p) return null;
  return {
    id: `sp-playlist-${p.id}`,
    externalId: p.id,
    provider: 'spotify',
    title: p.name,
    subtitle: p.description || `By ${p.owner?.display_name || 'Spotify'}`,
    owner: p.owner?.display_name || 'Spotify',
    totalTracks: p.tracks?.total ?? 0,
    imageUrl: p.images?.[0]?.url || '',
    externalUrl: p.external_urls?.spotify || '',
  };
}

export async function searchSpotify(q, type = 'track,artist,album,playlist', limit = 10) {
  const params = new URLSearchParams({
    q: q.trim(),
    type,
    limit: String(Math.min(10, Math.max(1, Number(limit) || 10))),
  });
  const data = await spotifyFetch(`/search?${params.toString()}`);
  return {
    provider: 'spotify',
    tracks: (data.tracks?.items || []).map(mapTrack).filter(Boolean),
    artists: (data.artists?.items || []).map(mapArtist).filter(Boolean),
    albums: (data.albums?.items || []).map(mapAlbum).filter(Boolean),
    playlists: (data.playlists?.items || []).map(mapPlaylist).filter(Boolean),
  };
}

export async function getSpotifyTrack(id) {
  const cleanId = id.replace(/^sp-track-/, '');
  const data = await spotifyFetch(`/tracks/${cleanId}`);
  return mapTrack(data);
}

export async function getSpotifyArtist(id) {
  const cleanId = id.replace(/^sp-artist-/, '');
  const [artist, topTracksRes, albumsRes, relatedRes] = await Promise.all([
    spotifyFetch(`/artists/${cleanId}`),
    spotifyFetch(`/artists/${cleanId}/top-tracks?market=US`).catch(() => ({ tracks: [] })),
    spotifyFetch(`/artists/${cleanId}/albums?include_groups=album,single&limit=10`).catch(() => ({ items: [] })),
    spotifyFetch(`/artists/${cleanId}/related-artists`).catch(() => ({ artists: [] })),
  ]);

  return {
    ...mapArtist(artist),
    topTracks: (topTracksRes.tracks || []).map(mapTrack).filter(Boolean),
    albums: (albumsRes.items || []).map(mapAlbum).filter(Boolean),
    relatedArtists: (relatedRes.artists || []).slice(0, 6).map(mapArtist).filter(Boolean),
  };
}

export async function getSpotifyAlbum(id) {
  const cleanId = id.replace(/^sp-album-/, '');
  const data = await spotifyFetch(`/albums/${cleanId}`);
  const mappedAlbum = mapAlbum(data);
  const tracks = (data.tracks?.items || []).map((t) => ({
    id: `sp-track-${t.id}`,
    externalId: t.id,
    provider: 'spotify',
    title: t.name,
    artist: (t.artists || []).map((a) => a.name).join(', ') || mappedAlbum.artist,
    artistId: t.artists?.[0]?.id ? `sp-artist-${t.artists[0].id}` : mappedAlbum.artistId,
    album: mappedAlbum.title,
    albumId: mappedAlbum.id,
    releaseDate: mappedAlbum.releaseDate,
    duration: Math.round((t.duration_ms || 0) / 1000),
    imageUrl: mappedAlbum.imageUrl,
    externalUrl: t.external_urls?.spotify || '',
    playable: false,
  }));
  return { ...mappedAlbum, tracks };
}

export async function getSpotifyPlaylist(id) {
  const cleanId = id.replace(/^sp-playlist-/, '');
  const data = await spotifyFetch(`/playlists/${cleanId}`);
  const mapped = mapPlaylist(data);
  const tracks = (data.tracks?.items || [])
    .map((item) => mapTrack(item?.track))
    .filter(Boolean);
  return { ...mapped, tracks };
}

export async function getSpotifyNewReleases(limit = 10) {
  const safeLimit = Math.min(10, Math.max(1, Number(limit) || 10));
  try {
    const data = await spotifyFetch(`/browse/new-releases?limit=${safeLimit}`);
    return (data.albums?.items || []).map(mapAlbum).filter(Boolean);
  } catch {
    const res = await searchSpotify('year:2026', 'album', safeLimit);
    return res.albums;
  }
}

export async function getSpotifyFeaturedPlaylists(limit = 10) {
  const safeLimit = Math.min(10, Math.max(1, Number(limit) || 10));
  try {
    const data = await spotifyFetch(`/browse/featured-playlists?limit=${safeLimit}`);
    return (data.playlists?.items || []).map(mapPlaylist).filter(Boolean);
  } catch {
    const res = await searchSpotify('Top Hits', 'playlist', safeLimit);
    return res.playlists;
  }
}
