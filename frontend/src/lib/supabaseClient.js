import { createClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

function isValidSupabaseUrl(url) {
  if (!url || url.includes('your-project-id')) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

if (!isValidSupabaseUrl(rawUrl)) {
  console.error(
    '[Supabase] Invalid or missing VITE_SUPABASE_URL in frontend/.env:',
    rawUrl || '(empty)'
  );
}

if (!rawAnonKey || rawAnonKey.includes('your-supabase-anon-key')) {
  console.error('[Supabase] Missing or placeholder VITE_SUPABASE_ANON_KEY in frontend/.env.');
}

/**
 * Browser Supabase client using only the public VITE_SUPABASE_ANON_KEY.
 * Returns null if environment variables are missing or invalid.
 */
export const supabase =
  isValidSupabaseUrl(rawUrl) && rawAnonKey && !rawAnonKey.includes('your-supabase-anon-key')
    ? createClient(rawUrl, rawAnonKey, {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true,
        },
      })
    : null;
