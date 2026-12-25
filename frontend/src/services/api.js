import { supabase } from '../lib/supabaseClient';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

async function getAccessToken() {
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || '';
  }
  try {
    const raw =
      localStorage.getItem('pulse_auth_session') ||
      sessionStorage.getItem('pulse_auth_session');
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.id ? `local-session:${parsed.id}` : '';
  } catch {
    return '';
  }
}

/**
 * Authenticated fetch wrapper for backend API calls.
 */
export async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  const token = await getAccessToken();

  let response;
  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    });
  } catch (networkErr) {
    console.error(`[API] Backend connection failure for ${url}:`, networkErr);
    throw new Error(`Unable to reach backend API at ${url}. Ensure the backend server is running.`);
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    console.error(`[API] Request failed (${response.status}) for ${url}:`, errorBody);
    throw new Error(errorBody.message || `Request failed with status ${response.status}`);
  }

  return response.json();
}

export const api = {
  getHealth: () => apiRequest('/health'),
  getTracks: () => apiRequest('/tracks'),
  getRecommendations: (payload) =>
    apiRequest('/recommendations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  spotifySearch: (q, type = 'track,artist,album,playlist', limit = 10) =>
    apiRequest(`/spotify/search?q=${encodeURIComponent(q)}&type=${encodeURIComponent(type)}&limit=${limit}`),
  spotifyTrack: (id) => apiRequest(`/spotify/tracks/${encodeURIComponent(id)}`),
  spotifyArtist: (id) => apiRequest(`/spotify/artists/${encodeURIComponent(id)}`),
  spotifyAlbum: (id) => apiRequest(`/spotify/albums/${encodeURIComponent(id)}`),
  spotifyPlaylist: (id) => apiRequest(`/spotify/playlists/${encodeURIComponent(id)}`),
  spotifyNewReleases: (limit = 10) => apiRequest(`/spotify/new-releases?limit=${limit}`),
  spotifyFeaturedPlaylists: (limit = 10) => apiRequest(`/spotify/featured-playlists?limit=${limit}`),
  spotifyAuthUrl: () => apiRequest('/spotify/auth/url'),
  spotifyAuthStatus: () => apiRequest('/spotify/auth/status'),
  spotifyAuthToken: () => apiRequest('/spotify/auth/token'),
  spotifyDisconnect: () => apiRequest('/spotify/auth/disconnect', { method: 'POST' }),
  spotifyPlayerPlay: (deviceId, uri) =>
    apiRequest('/spotify/player/play', {
      method: 'PUT',
      body: JSON.stringify({ deviceId, uri }),
    }),
  audiusTrending: (limit = 10) => apiRequest(`/audius/trending?limit=${limit}`),
  audiusSearch: (q, limit = 10) =>
    apiRequest(`/audius/search?q=${encodeURIComponent(q)}&limit=${limit}`),
};
