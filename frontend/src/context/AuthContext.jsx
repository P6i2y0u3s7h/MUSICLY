import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import { getSharedAudio } from '../hooks/useAudioPlayer';

const AuthContext = createContext(null);

const SESSION_STORAGE_KEY = 'pulse_auth_session';
const USERS_STORAGE_KEY = 'pulse_registered_users';

const PRIVATE_CACHE_KEYS = [
  SESSION_STORAGE_KEY,
  'pulse_liked_tracks',
  'pulse_user_playlists',
  'pulse_recently_played',
  'pulse_saved_albums',
  'pulse_followed_artists',
  'pulse_search_history',
];

function readJson(storage, key, fallback) {
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function readStoredSession() {
  if (typeof window === 'undefined') return null;
  return (
    readJson(localStorage, SESSION_STORAGE_KEY, null) ||
    readJson(sessionStorage, SESSION_STORAGE_KEY, null)
  );
}

const syncedUserIds = new Set();
let profilesTableMissing = false;

async function syncProfileToSupabase(authUser) {
  if (!supabase || !authUser?.id || profilesTableMissing || syncedUserIds.has(authUser.id)) {
    return;
  }
  syncedUserIds.add(authUser.id);

  const displayName =
    authUser.user_metadata?.full_name ||
    authUser.email?.split('@')[0] ||
    'MUSICLY Listener';

  const { error } = await supabase.from('profiles').upsert(
    {
      id: authUser.id,
      display_name: displayName,
      email: authUser.email,
      avatar_url: authUser.user_metadata?.avatar_url || null,
    },
    { onConflict: 'id' }
  );

  if (error) {
    if (error.code === 'PGRST205' || /schema cache|not find/i.test(error.message || '')) {
      profilesTableMissing = true;
      console.info('[Auth] Supabase tables not yet migrated; profile sync paused until SQL migrations are run.');
    } else {
      syncedUserIds.delete(authUser.id);
      console.warn('[Auth] Profile sync warning:', error.message);
    }
  }
}

function mapSupabaseUser(authUser) {
  if (!authUser) return null;
  return {
    id: authUser.id,
    name:
      authUser.user_metadata?.full_name ||
      authUser.email?.split('@')[0] ||
      'MUSICLY Listener',
    email: authUser.email,
    plan: 'MUSICLY Listener',
    avatarUrl: authUser.user_metadata?.avatar_url || null,
    avatarGradient: 'from-emerald-500 to-teal-700',
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (supabase ? null : readStoredSession()));
  const [session, setSession] = useState(() => {
    if (supabase) return null;
    const stored = readStoredSession();
    return stored ? { access_token: `local-session:${stored.id}` } : null;
  });
  const [loading, setLoading] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) return undefined;

    supabase.auth.getSession().then(({ data }) => {
      const nextSession = data.session ?? null;
      const authUser = nextSession?.user ?? null;
      setSession(nextSession);
      if (authUser) {
        setUser(mapSupabaseUser(authUser));
        syncProfileToSupabase(authUser).catch(() => {});
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      const authUser = nextSession?.user ?? null;
      setSession(nextSession);
      if (authUser) {
        setUser(mapSupabaseUser(authUser));
        syncProfileToSupabase(authUser).catch(() => {});
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const refreshSession = useCallback(async () => {
    if (!supabase) return session;
    const { data, error } = await supabase.auth.refreshSession();
    if (error) throw error;
    setSession(data.session ?? null);
    setUser(data.session?.user ? mapSupabaseUser(data.session.user) : null);
    return data.session;
  }, [session]);

  const signUp = useCallback(async ({ name, email, password }) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    if (!supabase) {
      console.error('[Auth] Signup blocked: Supabase client is not initialized. Check frontend/.env.');
      throw new Error(
        'Authentication service is not configured. Verify VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env and restart the dev server.'
      );
    }

    let data;
    let error;
    try {
      ({ data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { full_name: cleanName },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      }));
    } catch (networkErr) {
      console.error('[Auth] Network failure during Supabase signUp:', networkErr);
      throw new Error(
        'Network error: Unable to reach Supabase Authentication. Check your internet connection and VITE_SUPABASE_URL.'
      );
    }

    if (error) {
      const isNetworkError =
        error.name === 'AuthRetryableFetchError' ||
        /failed to fetch|network/i.test(error.message || '');
      if (isNetworkError) {
        console.error('[Auth] Supabase Auth network failure:', error);
        throw new Error(
          'Network error: Could not connect to Supabase Auth. Verify VITE_SUPABASE_URL and your network connection.'
        );
      }
      console.error('[Auth] Supabase Auth signup error:', error.status, error.message);
      throw new Error(error.message || 'Signup failed. Please check your details and try again.');
    }

    if (data?.user) {
      await syncProfileToSupabase({
        ...data.user,
        user_metadata: { ...data.user.user_metadata, full_name: cleanName },
      });
      if (data.session) {
        setSession(data.session);
        setUser(mapSupabaseUser(data.user));
      }
    }

    return { needsConfirmation: !data?.session, user: data?.user ?? null };
  }, []);

  const signIn = useCallback(async ({ email, password, rememberMe = true }) => {
    const cleanEmail = email.trim().toLowerCase();

    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) throw error;
      setSession(data.session ?? null);
      if (data.user) {
        await syncProfileToSupabase(data.user);
        setUser(mapSupabaseUser(data.user));
      }
      return;
    }

    const users = readJson(localStorage, USERS_STORAGE_KEY, []);
    const found = users.find((u) => u.email === cleanEmail);
    if (!found) {
      throw new Error('No account found with this email. Please sign up first.');
    }
    if (found.password !== password) {
      throw new Error('Incorrect password. Please try again.');
    }
    const { password: _pw, ...publicUser } = found;
    const targetStorage = rememberMe ? localStorage : sessionStorage;
    targetStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(publicUser));
    setSession({ access_token: `local-session:${publicUser.id}` });
    setUser(publicUser);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (supabase) {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/` },
      });
      if (error) throw error;
      return;
    }

    const googleUser = {
      id: 'google-demo-user',
      name: 'Alex Rivera',
      email: 'alex.rivera@gmail.com',
      plan: 'MUSICLY Listener',
      avatarGradient: 'from-emerald-500 to-teal-700',
    };
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(googleUser));
    setSession({ access_token: `local-session:${googleUser.id}` });
    setUser(googleUser);
  }, []);

  const requestPasswordReset = useCallback(async (email) => {
    const cleanEmail = email.trim().toLowerCase();
    if (supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      return;
    }
    const users = readJson(localStorage, USERS_STORAGE_KEY, []);
    if (!users.some((u) => u.email === cleanEmail)) {
      throw new Error('No registered account found for that email address.');
    }
  }, []);

  const updatePassword = useCallback(async (newPassword, emailForFallback = '') => {
    if (supabase) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      return;
    }
    if (emailForFallback) {
      const users = readJson(localStorage, USERS_STORAGE_KEY, []);
      const updated = users.map((u) =>
        u.email === emailForFallback.toLowerCase() ? { ...u, password: newPassword } : u
      );
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(updated));
    }
  }, []);

  const signOut = useCallback(async () => {
    // 1. Stop any active HTML5 Audio playback immediately
    const audio = getSharedAudio();
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }

    // 2. Sign out from Supabase Auth
    if (supabase) {
      await supabase.auth.signOut();
    }

    // 3. Clear all private user-specific cached state
    PRIVATE_CACHE_KEYS.forEach((key) => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });

    setSession(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isAuthenticated: Boolean(user),
        isSupabaseConfigured: Boolean(supabase),
        signIn,
        signUp,
        signInWithGoogle,
        requestPasswordReset,
        updatePassword,
        refreshSession,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
