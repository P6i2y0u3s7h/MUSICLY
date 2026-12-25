import { supabase } from '../lib/supabaseClient';
import { TRACKS, ALBUMS, ARTISTS, FEATURED_PLAYLISTS, GENRES, resolveTrackAudio } from '../data/mockCatalog';

export const STORAGE_BUCKETS = {
  ALBUM_ARTWORK: 'album-artwork',
  ARTIST_IMAGES: 'artist-images',
  PROFILE_IMAGES: 'profile-images',
  AUDIO_TRACKS: 'audio-tracks',
};

export function getStoragePublicUrl(bucket, path) {
  if (!supabase || !path) return path || '';
  if (/^(https?:|blob:|data:)/i.test(path)) return path;
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data?.publicUrl || '';
}

/**
 * Resolves a playable audio URL from Supabase DB / Storage (`audio-tracks` bucket).
 * Returns null if schema is unmigrated or no matching audio file is stored.
 */
export async function resolveSupabaseAudioUrl(track) {
  if (!track) return null;

  // 1. Direct valid audio URL already attached to the track
  const direct = track.audioUrl || track.audio_url;
  if (direct && /^(https?:|blob:|data:)/i.test(direct)) {
    return direct;
  }

  // 2. Storage path already attached
  if (direct && supabase) {
    return getStoragePublicUrl(STORAGE_BUCKETS.AUDIO_TRACKS, direct);
  }

  // 3. Look up matching published song in Supabase `songs` table
  if (!supabase || dbSchemaMissing) return null;

  try {
    let query = supabase
      .from('songs')
      .select('audio_url')
      .eq('is_published', true)
      .limit(1);

    if (track.externalId) {
      query = query.eq('external_id', track.externalId);
    } else if (track.title) {
      query = query.ilike('title', track.title);
    } else {
      return null;
    }

    const { data, error } = await query;
    if (error) {
      markMissingIfSchemaError(error);
      return null;
    }

    const storedUrl = data?.[0]?.audio_url;
    if (!storedUrl) return null;
    return getStoragePublicUrl(STORAGE_BUCKETS.AUDIO_TRACKS, storedUrl);
  } catch {
    return null;
  }
}

export async function uploadProfileImage(userId, file) {
  if (!supabase || !userId || !file) return null;
  const ext = file.name.split('.').pop() || 'png';
  const filePath = `${userId}/avatar.${ext}`;
  const { error } = await supabase.storage
    .from(STORAGE_BUCKETS.PROFILE_IMAGES)
    .upload(filePath, file, { upsert: true });
  if (error) throw error;
  return getStoragePublicUrl(STORAGE_BUCKETS.PROFILE_IMAGES, filePath);
}

export async function uploadPlaylistCover(playlistId, file) {
  if (!file) return null;
  if (!supabase) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });
  }
  const ext = file.name.split('.').pop() || 'png';
  const filePath = `playlists/${playlistId}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from(STORAGE_BUCKETS.ALBUM_ARTWORK)
    .upload(filePath, file, { upsert: true });
  if (error) throw error;
  return getStoragePublicUrl(STORAGE_BUCKETS.ALBUM_ARTWORK, filePath);
}

export async function reorderPlaylistSongsInDb(playlistId, orderedSongIds) {
  if (!supabase) return;
  const updates = orderedSongIds.map((songId, idx) =>
    supabase
      .from('playlist_songs')
      .update({ position: idx })
      .eq('playlist_id', playlistId)
      .eq('song_id', songId)
  );
  await Promise.all(updates);
}

export async function fetchSongs() {
  if (!supabase) return TRACKS.map(resolveTrackAudio);
  const { data, error } = await supabase
    .from('songs')
    .select('*, artist:artists(id, name), album:albums(id, title)')
    .eq('is_published', true);
  if (error || !data?.length) return TRACKS.map(resolveTrackAudio);
  return data;
}

export async function fetchAlbums() {
  if (!supabase) return ALBUMS;
  const { data, error } = await supabase
    .from('albums')
    .select('*, artist:artists(id, name)')
    .eq('is_published', true);
  if (error || !data?.length) return ALBUMS;
  return data;
}

export async function fetchArtists() {
  if (!supabase) return ARTISTS;
  const { data, error } = await supabase
    .from('artists')
    .select('*')
    .eq('is_published', true);
  if (error || !data?.length) return ARTISTS;
  return data;
}

export async function fetchPlaylists() {
  if (!supabase) return FEATURED_PLAYLISTS;
  const { data, error } = await supabase
    .from('playlists')
    .select('*, playlist_songs(song_id, position)');
  if (error || !data?.length) return FEATURED_PLAYLISTS;
  return data;
}

export async function createPlaylistInDb({ userId, title, description = '' }) {
  if (!supabase || !userId) return null;
  const { data, error } = await supabase
    .from('playlists')
    .insert([{ user_id: userId, title, description }])
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updatePlaylistInDb(playlistId, updates) {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('playlists')
    .update(updates)
    .eq('id', playlistId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deletePlaylistInDb(playlistId) {
  if (!supabase) return;
  const { error } = await supabase.from('playlists').delete().eq('id', playlistId);
  if (error) throw error;
}

export async function addSongToPlaylistInDb(playlistId, songId, position = 0) {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('playlist_songs')
    .insert([{ playlist_id: playlistId, song_id: songId, position }])
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function removeSongFromPlaylistInDb(playlistId, songId) {
  if (!supabase) return;
  const { error } = await supabase
    .from('playlist_songs')
    .delete()
    .eq('playlist_id', playlistId)
    .eq('song_id', songId);
  if (error) throw error;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let dbSchemaMissing = false;

function markMissingIfSchemaError(error) {
  if (error && (error.code === 'PGRST205' || /schema cache|not find/i.test(error.message || ''))) {
    dbSchemaMissing = true;
    return true;
  }
  return false;
}

export async function toggleLikedSongInDb(userId, songId, currentlyLiked) {
  if (!supabase || !userId || dbSchemaMissing || !UUID_REGEX.test(songId)) return;
  if (currentlyLiked) {
    const { error } = await supabase
      .from('liked_songs')
      .delete()
      .eq('user_id', userId)
      .eq('song_id', songId);
    if (error && !markMissingIfSchemaError(error)) throw error;
  } else {
    const { error } = await supabase
      .from('liked_songs')
      .insert([{ user_id: userId, song_id: songId }]);
    if (error && !markMissingIfSchemaError(error)) throw error;
  }
}

export async function fetchListeningHistory(userId) {
  if (!supabase || !userId || dbSchemaMissing) return [];
  const { data, error } = await supabase
    .from('listening_history')
    .select('*, song:songs(*)')
    .eq('user_id', userId)
    .order('played_at', { ascending: false })
    .limit(20);
  if (error) {
    if (markMissingIfSchemaError(error)) return [];
    throw error;
  }
  return data || [];
}

export async function recordListeningHistoryInDb(userId, songId) {
  if (!supabase || !userId || dbSchemaMissing || !UUID_REGEX.test(songId)) return;
  const { error } = await supabase.from('listening_history').insert([{ user_id: userId, song_id: songId }]);
  if (error) markMissingIfSchemaError(error);
}

export async function updateUserProfileInDb(userId, updates) {
  if (!supabase || !userId) return null;
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

function parsePlayCount(playsStr) {
  if (typeof playsStr === 'number') return playsStr;
  return Number(String(playsStr || '0').replace(/,/g, '')) || 0;
}

/**
 * Queries Supabase across songs, artists, albums, playlists, and genres in parallel.
 * Falls back to local catalog filtering when Supabase credentials are not configured.
 */
export async function searchCatalog({ q = '', genre = '', artist = '', sort = 'popularity' }) {
  const cleanQ = q.trim().toLowerCase();
  const cleanGenre = genre.trim().toLowerCase();
  const cleanArtist = artist.trim();

  if (supabase) {
    let songsQ = supabase
      .from('songs')
      .select('*, artist:artists(id, name, genre, image_url), album:albums(id, title, cover_url)')
      .eq('is_published', true);
    if (cleanQ) songsQ = songsQ.ilike('title', `%${cleanQ}%`);
    if (cleanGenre) songsQ = songsQ.ilike('genre', `%${cleanGenre}%`);
    if (cleanArtist) songsQ = songsQ.eq('artist_id', cleanArtist);
    songsQ =
      sort === 'title'
        ? songsQ.order('title', { ascending: true })
        : songsQ.order('play_count', { ascending: false });

    let artistsQ = supabase.from('artists').select('*').eq('is_published', true);
    if (cleanQ) artistsQ = artistsQ.ilike('name', `%${cleanQ}%`);
    if (cleanGenre) artistsQ = artistsQ.ilike('genre', `%${cleanGenre}%`);

    let albumsQ = supabase.from('albums').select('*, artist:artists(id, name)').eq('is_published', true);
    if (cleanQ) albumsQ = albumsQ.ilike('title', `%${cleanQ}%`);
    if (cleanArtist) albumsQ = albumsQ.eq('artist_id', cleanArtist);

    let playlistsQ = supabase.from('playlists').select('*').eq('is_public', true);
    if (cleanQ) playlistsQ = playlistsQ.ilike('title', `%${cleanQ}%`);

    const [sRes, aRes, alRes, pRes] = await Promise.all([
      songsQ.limit(20),
      artistsQ.limit(12),
      albumsQ.limit(12),
      playlistsQ.limit(12),
    ]);

    if (!sRes.error && !aRes.error && !alRes.error && !pRes.error) {
      const matchingGenres = GENRES.filter((g) =>
        cleanQ ? g.name.toLowerCase().includes(cleanQ) : true
      );
      return {
        songs: sRes.data || [],
        artists: aRes.data || [],
        albums: alRes.data || [],
        playlists: pRes.data || [],
        genres: cleanQ ? matchingGenres : [],
      };
    }
  }

  let songs = TRACKS.filter((t) => {
    const matchesQ =
      !cleanQ ||
      t.title.toLowerCase().includes(cleanQ) ||
      t.artist.toLowerCase().includes(cleanQ) ||
      t.album.toLowerCase().includes(cleanQ) ||
      t.genre.toLowerCase().includes(cleanQ);
    const matchesGenre = !cleanGenre || t.genre.toLowerCase().includes(cleanGenre);
    const matchesArtist = !cleanArtist || t.artistId === cleanArtist;
    return matchesQ && matchesGenre && matchesArtist;
  }).map(resolveTrackAudio);

  songs =
    sort === 'title'
      ? [...songs].sort((a, b) => a.title.localeCompare(b.title))
      : [...songs].sort((a, b) => parsePlayCount(b.plays) - parsePlayCount(a.plays));

  const artists = ARTISTS.filter((a) => {
    const matchesQ =
      !cleanQ ||
      a.name.toLowerCase().includes(cleanQ) ||
      a.genre.toLowerCase().includes(cleanQ);
    const matchesGenre = !cleanGenre || a.genre.toLowerCase().includes(cleanGenre);
    const matchesArtist = !cleanArtist || a.id === cleanArtist;
    return matchesQ && matchesGenre && matchesArtist;
  });

  const albums = ALBUMS.filter((al) => {
    const matchesQ =
      !cleanQ ||
      al.title.toLowerCase().includes(cleanQ) ||
      al.artist.toLowerCase().includes(cleanQ);
    const matchesArtist = !cleanArtist || al.artistId === cleanArtist;
    return matchesQ && matchesArtist;
  });

  const playlists = FEATURED_PLAYLISTS.filter(
    (p) =>
      !cleanQ ||
      p.title.toLowerCase().includes(cleanQ) ||
      p.subtitle.toLowerCase().includes(cleanQ)
  );

  const genres = GENRES.filter((g) => cleanQ && g.name.toLowerCase().includes(cleanQ));

  return { songs, artists, albums, playlists, genres };
}
