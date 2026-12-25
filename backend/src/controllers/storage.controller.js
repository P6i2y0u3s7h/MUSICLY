import { supabase } from '../config/supabase.js';

export const STORAGE_BUCKETS = [
  'album-artwork',
  'artist-images',
  'profile-images',
  'audio-tracks',
];

export async function getStorageBuckets(_req, res, next) {
  try {
    if (!supabase) {
      return res.status(200).json({
        source: 'unconfigured',
        buckets: STORAGE_BUCKETS,
      });
    }

    const { data, error } = await supabase.storage.listBuckets();
    if (error) throw error;

    return res.status(200).json({
      source: 'supabase',
      buckets: (data || []).map((b) => b.name),
    });
  } catch (err) {
    return next(err);
  }
}
