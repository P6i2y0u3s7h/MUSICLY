import { supabase } from '../config/supabase.js';

export async function listPublishedSongs({ genre, q } = {}) {
  if (!supabase) return { source: 'unconfigured', tracks: [] };

  let query = supabase
    .from('songs')
    .select('*, artist:artists(id, name, genre, image_url), album:albums(id, title, cover_url, release_year)')
    .eq('is_published', true)
    .order('created_at', { ascending: false });

  if (genre) query = query.ilike('genre', `%${genre}%`);
  if (q) query = query.ilike('title', `%${q}%`);

  const { data, error } = await query;
  if (error) throw error;
  return { source: 'supabase', tracks: data || [] };
}
