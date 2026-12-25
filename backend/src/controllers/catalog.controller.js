import { supabase } from '../config/supabase.js';

export async function getTracks(req, res, next) {
  try {
    if (!supabase) {
      return res.status(200).json({
        source: 'unconfigured',
        tracks: [],
        message: 'Supabase not configured; set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.',
      });
    }

    let query = supabase
      .from('songs')
      .select('*, artist:artists(id, name, genre, image_url), album:albums(id, title, cover_url, release_year)')
      .eq('is_published', true)
      .order('created_at', { ascending: false });

    if (req.query.genre) {
      query = query.ilike('genre', `%${req.query.genre}%`);
    }
    if (req.query.q) {
      query = query.ilike('title', `%${req.query.q}%`);
    }

    const { data, error } = await query;
    if (error) throw error;

    return res.status(200).json({ source: 'supabase', tracks: data || [] });
  } catch (err) {
    return next(err);
  }
}

export async function getAlbums(_req, res, next) {
  try {
    if (!supabase) {
      return res.status(200).json({ source: 'unconfigured', albums: [] });
    }

    const { data, error } = await supabase
      .from('albums')
      .select('*, artist:artists(id, name)')
      .eq('is_published', true)
      .order('release_year', { ascending: false });

    if (error) throw error;
    return res.status(200).json({ source: 'supabase', albums: data || [] });
  } catch (err) {
    return next(err);
  }
}

export async function getAlbumById(req, res, next) {
  try {
    if (!supabase) {
      return res.status(200).json({ source: 'unconfigured', album: null });
    }

    const { data, error } = await supabase
      .from('albums')
      .select('*, artist:artists(*), songs(*)')
      .eq('id', req.params.id)
      .single();

    if (error) throw error;
    return res.status(200).json({ source: 'supabase', album: data });
  } catch (err) {
    return next(err);
  }
}

export async function getArtists(_req, res, next) {
  try {
    if (!supabase) {
      return res.status(200).json({ source: 'unconfigured', artists: [] });
    }

    const { data, error } = await supabase
      .from('artists')
      .select('*')
      .eq('is_published', true)
      .order('name', { ascending: true });

    if (error) throw error;
    return res.status(200).json({ source: 'supabase', artists: data || [] });
  } catch (err) {
    return next(err);
  }
}

export async function getArtistById(req, res, next) {
  try {
    if (!supabase) {
      return res.status(200).json({ source: 'unconfigured', artist: null });
    }

    const { data, error } = await supabase
      .from('artists')
      .select('*, albums(*), songs(*)')
      .eq('id', req.params.id)
      .single();

    if (error) throw error;
    return res.status(200).json({ source: 'supabase', artist: data });
  } catch (err) {
    return next(err);
  }
}
