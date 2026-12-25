import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Settings, Volume2, Shield, Sparkles, Music2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { api } from '../services/api';
import { Button } from '../components/common/Button';

export function SettingsPage() {
  const { user, signOut } = useAuth();
  const { spotifyStatus, refreshSpotifyStatus, spotifySdkReady } = usePlayer();
  const [searchParams] = useSearchParams();
  const [quality, setQuality] = useState('high');
  const [autoplay, setAutoplay] = useState(true);
  const [normalizeVolume, setNormalizeVolume] = useState(true);
  const [spotifyError, setSpotifyError] = useState('');
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    const err = searchParams.get('spotify_error');
    const ok = searchParams.get('spotify');
    if (err) setSpotifyError(err);
    if (ok === 'connected') {
      refreshSpotifyStatus();
    }
  }, [searchParams, refreshSpotifyStatus]);

  const handleConnectSpotify = async () => {
    try {
      setSpotifyError('');
      setConnecting(true);
      const res = await api.spotifyAuthUrl();
      if (res?.url) {
        window.location.href = res.url;
      }
    } catch (err) {
      setSpotifyError(err.message || 'Unable to initiate Spotify OAuth.');
      setConnecting(false);
    }
  };

  const handleDisconnectSpotify = async () => {
    await api.spotifyDisconnect().catch(() => {});
    await refreshSpotifyStatus();
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-8">
      <div className="flex items-center gap-3">
        <Settings className="h-6 w-6 text-[#1DB954]" />
        <h1 className="text-2xl font-bold text-white">Settings</h1>
      </div>

      {/* Account */}
      <section className="space-y-4 rounded-xl bg-[#181818] p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Shield className="h-4 w-4 text-[#1DB954]" />
          <h2>Account</h2>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
          <div>
            <p className="text-sm font-semibold text-white">{user?.name || 'Guest'}</p>
            <p className="text-xs text-[#B3B3B3]">{user?.email || 'Not signed in'}</p>
          </div>
          {user ? (
            <Button variant="secondary" size="sm" onClick={signOut}>
              Log out
            </Button>
          ) : (
            <Link to="/login">
              <Button size="sm">Log in</Button>
            </Link>
          )}
        </div>
      </section>

      {/* Spotify Web Playback SDK Connection */}
      <section className="space-y-4 rounded-xl bg-[#181818] p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Music2 className="h-4 w-4 text-[#1DB954]" />
          <h2>Spotify Web Playback SDK</h2>
        </div>

        {spotifyError && (
          <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{spotifyError}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
          <div className="space-y-1">
            {spotifyStatus.connected ? (
              <>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-white">
                  <CheckCircle2 className="h-4 w-4 text-[#1DB954]" />
                  <span>Connected as {spotifyStatus.displayName}</span>
                </p>
                <p className="text-xs text-[#B3B3B3]">
                  Plan: <span className="uppercase text-white">{spotifyStatus.product}</span>
                  {spotifyStatus.isPremium
                    ? spotifySdkReady
                      ? ' • Web Playback SDK Ready'
                      : ' • Initializing SDK...'
                    : ' • Spotify Premium required for SDK playback (Audius streams free)'}
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-white">Connect Spotify Account</p>
                <p className="text-xs text-[#B3B3B3]">
                  Requires Spotify Premium for full-track SDK playback. Audius tracks stream free without connecting.
                </p>
              </>
            )}
          </div>

          {spotifyStatus.connected ? (
            <Button variant="secondary" size="sm" onClick={handleDisconnectSpotify}>
              Disconnect
            </Button>
          ) : (
            <Button size="sm" onClick={handleConnectSpotify} disabled={connecting}>
              {connecting ? 'Connecting...' : 'Connect Spotify'}
            </Button>
          )}
        </div>
      </section>

      {/* Audio Quality */}
      <section className="space-y-4 rounded-xl bg-[#181818] p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Volume2 className="h-4 w-4 text-[#1DB954]" />
          <h2>Audio Quality & Playback</h2>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <div>
            <p className="text-sm font-medium text-white">Streaming quality</p>
            <p className="text-xs text-[#B3B3B3]">Higher quality uses more bandwidth</p>
          </div>
          <select
            value={quality}
            onChange={(e) => setQuality(e.target.value)}
            aria-label="Streaming quality"
            className="rounded-lg border border-white/10 bg-[#242424] px-3 py-2 text-xs text-white focus:border-[#1DB954] focus:outline-none"
          >
            <option value="normal">Normal (96 kbps)</option>
            <option value="high">High (160 kbps)</option>
            <option value="very_high">Very High (320 kbps)</option>
          </select>
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-4 border-t border-white/10 pt-4">
          <div>
            <p className="text-sm font-medium text-white">Autoplay</p>
            <p className="text-xs text-[#B3B3B3]">Keep playing similar tracks when your queue ends</p>
          </div>
          <input
            type="checkbox"
            checked={autoplay}
            onChange={(e) => setAutoplay(e.target.checked)}
            className="h-4 w-4 accent-[#1DB954]"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-4 border-t border-white/10 pt-4">
          <div>
            <p className="text-sm font-medium text-white">Normalize volume</p>
            <p className="text-xs text-[#B3B3B3]">Set the same volume level for all songs</p>
          </div>
          <input
            type="checkbox"
            checked={normalizeVolume}
            onChange={(e) => setNormalizeVolume(e.target.checked)}
            className="h-4 w-4 accent-[#1DB954]"
          />
        </label>
      </section>

      {/* AI Assistant shortcut */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#181818] p-5">
        <div className="flex items-center gap-3">
          <Sparkles className="h-5 w-5 text-[#1DB954]" />
          <div>
            <p className="text-sm font-semibold text-white">AI Music Assistant</p>
            <p className="text-xs text-[#B3B3B3]">Generate custom mixes using Groq AI</p>
          </div>
        </div>
        <Link to="/ai-assistant">
          <Button size="sm" variant="secondary">
            Open Assistant
          </Button>
        </Link>
      </section>
    </div>
  );
}
