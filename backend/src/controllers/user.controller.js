import { supabase } from '../config/supabase.js';

export async function getProfile(req, res, next) {
  try {
    if (req.params.userId !== req.user?.id) {
      return res.status(403).json({ error: 'Forbidden: cannot access another user profile' });
    }
    if (!supabase) {
      return res.status(200).json({ source: 'unconfigured', profile: null });
    }
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', req.params.userId)
      .single();
    if (error) throw error;
    return res.status(200).json({ source: 'supabase', profile: data });
  } catch (err) {
    return next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    if (req.params.userId !== req.user?.id) {
      return res.status(403).json({ error: 'Forbidden: cannot modify another user profile' });
    }
    if (!supabase) {
      return res.status(503).json({ error: 'Supabase not configured' });
    }
    const { display_name, avatar_url } = req.body;
    const { data, error } = await supabase
      .from('profiles')
      .update({
        ...(display_name !== undefined && { display_name }),
        ...(avatar_url !== undefined && { avatar_url }),
      })
      .eq('id', req.params.userId)
      .select()
      .single();
    if (error) throw error;
    return res.status(200).json({ profile: data });
  } catch (err) {
    return next(err);
  }
}

export async function getLikedSongs(req, res, next) {
  try {
    if (req.params.userId !== req.user?.id) {
      return res.status(403).json({ error: 'Forbidden: cannot access another user liked songs' });
    }
    if (!supabase) {
      return res.status(200).json({ source: 'unconfigured', likedSongs: [] });
    }
    const { data, error } = await supabase
      .from('liked_songs')
      .select('*, song:songs(*)')
      .eq('user_id', req.params.userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return res.status(200).json({ source: 'supabase', likedSongs: data || [] });
  } catch (err) {
    return next(err);
  }
}

export async function getListeningHistory(req, res, next) {
  try {
    if (req.params.userId !== req.user?.id) {
      return res.status(403).json({ error: 'Forbidden: cannot access another user listening history' });
    }
    if (!supabase) {
      return res.status(200).json({ source: 'unconfigured', history: [] });
    }
    const { data, error } = await supabase
      .from('listening_history')
      .select('*, song:songs(*)')
      .eq('user_id', req.params.userId)
      .order('played_at', { ascending: false })
      .limit(20);
    if (error) throw error;
    return res.status(200).json({ source: 'supabase', history: data || [] });
  } catch (err) {
    return next(err);
  }
}
