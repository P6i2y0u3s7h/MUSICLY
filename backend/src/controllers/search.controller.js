import { supabase } from '../config/supabase.js';

export async function searchMusic(req, res, next) {
  try {
    const q = (req.query.q || '').trim();
    const genre = (req.query.genre || '').trim();
    const artist = (req.query.artist || '').trim();
    const sort = req.query.sort || 'popularity';

    if (!supabase) {
      return res.status(200).json({
        source: 'unconfigured',
        songs: [],
        artists: [],
        albums: [],
        playlists: [],
      });
    }

    let songsQuery = supabase
      .from('songs')
      .select('*, artist:artists(id, name, genre, image_url), album:albums(id, title, cover_url)')
      .eq('is_published', true);

    if (q) songsQuery = songsQuery.ilike('title', `%${q}%`);
    if (genre) songsQuery = songsQuery.ilike('genre', `%${genre}%`);
    if (artist) songsQuery = songsQuery.eq('artist_id', artist);

    songsQuery =
      sort === 'title'
        ? songsQuery.order('title', { ascending: true })
        : songsQuery.order('play_count', { ascending: false });

    let artistsQuery = supabase.from('artists').select('*').eq('is_published', true);
    if (q) artistsQuery = artistsQuery.ilike('name', `%${q}%`);
    if (genre) artistsQuery = artistsQuery.ilike('genre', `%${genre}%`);

    let albumsQuery = supabase
      .from('albums')
      .select('*, artist:artists(id, name)')
      .eq('is_published', true);
    if (q) albumsQuery = albumsQuery.ilike('title', `%${q}%`);
    if (artist) albumsQuery = albumsQuery.eq('artist_id', artist);

    let playlistsQuery = supabase.from('playlists').select('*').eq('is_public', true);
    if (q) playlistsQuery = playlistsQuery.ilike('title', `%${q}%`);

    const [songsRes, artistsRes, albumsRes, playlistsRes] = await Promise.all([
      songsQuery.limit(20),
      artistsQuery.limit(12),
      albumsQuery.limit(12),
      playlistsQuery.limit(12),
    ]);

    if (songsRes.error) throw songsRes.error;
    if (artistsRes.error) throw artistsRes.error;
    if (albumsRes.error) throw albumsRes.error;
    if (playlistsRes.error) throw playlistsRes.error;

    return res.status(200).json({
      source: 'supabase',
      songs: songsRes.data || [],
      artists: artistsRes.data || [],
      albums: albumsRes.data || [],
      playlists: playlistsRes.data || [],
    });
  } catch (err) {
    return next(err);
  }
}
