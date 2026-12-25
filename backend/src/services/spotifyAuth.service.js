import { env } from '../config/env.js';
import { isSpotifyConfigured } from './spotify.service.js';

const SPOTIFY_AUTH_URL = 'https://accounts.spotify.com/authorize';
const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';
const SPOTIFY_ME_URL = 'https://api.spotify.com/v1/me';

const SCOPES = [
  'streaming',
  'user-read-email',
  'user-read-private',
  'user-read-playback-state',
  'user-modify-playback-state',
].join(' ');

// In-memory per-user OAuth session store (never stored in frontend localStorage)
const userSpotifySessions = new Map();
const pendingOAuthStates = new Map();

export function createSpotifyAuthUrl(userId) {
  if (!isSpotifyConfigured()) {
    const err = new Error('Spotify Client ID/Secret are not configured on the backend.');
    err.statusCode = 503;
    throw err;
  }

  const state = `${userId}:${Date.now()}:${Math.random().toString(36).slice(2, 10)}`;
  pendingOAuthStates.set(state, { userId, createdAt: Date.now() });

  const params = new URLSearchParams({
    client_id: env.spotifyClientId,
    response_type: 'code',
    redirect_uri: env.spotifyRedirectUri,
    scope: SCOPES,
    state,
    show_dialog: 'true',
  });

  return `${SPOTIFY_AUTH_URL}?${params.toString()}`;
}

export async function exchangeSpotifyCode(code, state) {
  const pending = pendingOAuthStates.get(state);
  if (!pending) {
    const err = new Error('Invalid or expired OAuth state.');
    err.statusCode = 400;
    throw err;
  }
  pendingOAuthStates.delete(state);

  const credentials = Buffer.from(
    `${env.spotifyClientId}:${env.spotifyClientSecret}`
  ).toString('base64');

  const tokenRes = await fetch(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: env.spotifyRedirectUri,
    }),
  });

  if (!tokenRes.ok) {
    const text = await tokenRes.text().catch(() => '');
    const err = new Error(`Spotify OAuth token exchange failed: ${text}`);
    err.statusCode = tokenRes.status;
    throw err;
  }

  const tokenData = await tokenRes.json();
  const meRes = await fetch(SPOTIFY_ME_URL, {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  const me = meRes.ok ? await meRes.json() : {};

  const session = {
    accessToken: tokenData.access_token,
    refreshToken: tokenData.refresh_token,
    expiresAt: Date.now() + (tokenData.expires_in || 3600) * 1000,
    product: me.product || 'free',
    isPremium: me.product === 'premium',
    displayName: me.display_name || me.id || 'Spotify User',
  };

  userSpotifySessions.set(pending.userId, session);
  return session;
}

export async function getValidUserSpotifyToken(userId) {
  const session = userSpotifySessions.get(userId);
  if (!session) return null;

  if (Date.now() < session.expiresAt - 60_000) {
    return session;
  }

  if (!session.refreshToken) {
    userSpotifySessions.delete(userId);
    return null;
  }

  const credentials = Buffer.from(
    `${env.spotifyClientId}:${env.spotifyClientSecret}`
  ).toString('base64');

  const res = await fetch(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: session.refreshToken,
    }),
  });

  if (!res.ok) {
    userSpotifySessions.delete(userId);
    return null;
  }

  const refreshed = await res.json();
  const updated = {
    ...session,
    accessToken: refreshed.access_token,
    refreshToken: refreshed.refresh_token || session.refreshToken,
    expiresAt: Date.now() + (refreshed.expires_in || 3600) * 1000,
  };
  userSpotifySessions.set(userId, updated);
  return updated;
}

export function getUserSpotifyStatus(userId) {
  const session = userSpotifySessions.get(userId);
  if (!session) {
    return { connected: false, isPremium: false, product: null, displayName: null };
  }
  return {
    connected: true,
    isPremium: session.isPremium,
    product: session.product,
    displayName: session.displayName,
  };
}

export function disconnectUserSpotify(userId) {
  userSpotifySessions.delete(userId);
}
