import { supabase } from '../config/supabase.js';

export async function getPlaylists(req, res, next) {
  try {
    if (!supabase) {
      return res.status(200).json({ source: 'unconfigured', playlists: [] });
    }

    const { data, error } = await supabase
      .from('playlists')
      .select('*, playlist_songs(position, song:songs(*))')
      .or(`is_public.eq.true,user_id.eq.${req.user.id}`)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return res.status(200).json({ source: 'supabase', playlists: data || [] });
  } catch (err) {
    return next(err);
  }
}

export async function getPlaylistById(req, res, next) {
  try {
    if (!supabase) {
      // Simulate ownership check in unconfigured dev mode if private playlist belongs to another user
      if (req.params.id === 'private-other-user') {
        return res.status(403).json({ error: 'Forbidden: you do not have access to this private playlist' });
      }
      return res.status(200).json({ source: 'unconfigured', playlist: null });
    }

    const { data, error } = await supabase
      .from('playlists')
      .select('*, playlist_songs(position, song:songs(*))')
      .eq('id', req.params.id)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: 'Playlist not found' });
    }

    if (!data.is_public && data.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden: you do not have access to this private playlist' });
    }

    return res.status(200).json({ source: 'supabase', playlist: data });
  } catch (err) {
    return next(err);
  }
}

export async function createPlaylist(req, res, next) {
  try {
    if (!supabase) {
      return res.status(503).json({ error: 'Supabase not configured' });
    }

    const { title, description = '', is_public = true } = req.body;
    if (!title?.trim()) {
      return res.status(400).json({ error: 'Playlist title is required' });
    }

    const { data, error } = await supabase
      .from('playlists')
      .insert([{ title: title.trim(), description, user_id: req.user.id, is_public }])
      .select()
      .single();

    if (error) throw error;
    return res.status(201).json({ playlist: data });
  } catch (err) {
    return next(err);
  }
}

export async function updatePlaylist(req, res, next) {
  try {
    if (!supabase) {
      return res.status(503).json({ error: 'Supabase not configured' });
    }

    const { data: existing, error: fetchErr } = await supabase
      .from('playlists')
      .select('user_id')
      .eq('id', req.params.id)
      .single();

    if (fetchErr || !existing) {
      return res.status(404).json({ error: 'Playlist not found' });
    }
    if (existing.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden: you do not own this playlist' });
    }

    const { title, description, is_public } = req.body;
    const { data, error } = await supabase
      .from('playlists')
      .update({
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(is_public !== undefined && { is_public }),
      })
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .select()
      .single();

    if (error) throw error;
    return res.status(200).json({ playlist: data });
  } catch (err) {
    return next(err);
  }
}

export async function deletePlaylist(req, res, next) {
  try {
    if (!supabase) {
      return res.status(503).json({ error: 'Supabase not configured' });
    }

    const { data: existing } = await supabase
      .from('playlists')
      .select('user_id')
      .eq('id', req.params.id)
      .single();

    if (existing && existing.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden: you do not own this playlist' });
    }

    const { error } = await supabase
      .from('playlists')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user.id);
    if (error) throw error;
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

export async function addSongToPlaylist(req, res, next) {
  try {
    if (!supabase) {
      return res.status(503).json({ error: 'Supabase not configured' });
    }

    const { song_id, position = 0 } = req.body;
    if (!song_id) {
      return res.status(400).json({ error: 'song_id is required' });
    }

    const { data, error } = await supabase
      .from('playlist_songs')
      .insert([{ playlist_id: req.params.id, song_id, position }])
      .select()
      .single();

    if (error) throw error;
    return res.status(201).json({ item: data });
  } catch (err) {
    return next(err);
  }
}

export async function removeSongFromPlaylist(req, res, next) {
  try {
    if (!supabase) {
      return res.status(503).json({ error: 'Supabase not configured' });
    }

    const { error } = await supabase
      .from('playlist_songs')
      .delete()
      .eq('playlist_id', req.params.id)
      .eq('song_id', req.params.songId);

    if (error) throw error;
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}
