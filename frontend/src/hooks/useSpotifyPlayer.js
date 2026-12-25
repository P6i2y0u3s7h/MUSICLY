import { useState, useEffect, useRef, useCallback } from 'react';
import { api } from '../services/api';

let sdkScriptPromise = null;

function loadSpotifySdkScript() {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.Spotify?.Player) return Promise.resolve();
  if (sdkScriptPromise) return sdkScriptPromise;

  sdkScriptPromise = new Promise((resolve) => {
    window.onSpotifyWebPlaybackSDKReady = () => resolve();
    const script = document.createElement('script');
    script.src = 'https://sdk.scdn.co/spotify-player.js';
    script.async = true;
    document.body.appendChild(script);
  });

  return sdkScriptPromise;
}

/**
 * Official Spotify Web Playback SDK hook (requires connected Spotify Premium account).
 */
export function useSpotifyPlayer({ enabled = false, onTrackEnded } = {}) {
  const playerRef = useRef(null);
  const onEndedRef = useRef(onTrackEnded);
  onEndedRef.current = onTrackEnded;

  const [ready, setReady] = useState(false);
  const [deviceId, setDeviceId] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!enabled) {
      if (playerRef.current) {
        playerRef.current.disconnect();
        playerRef.current = null;
      }
      setReady(false);
      setDeviceId(null);
      setIsPlaying(false);
      return undefined;
    }

    let cancelled = false;

    loadSpotifySdkScript().then(() => {
      if (cancelled || !window.Spotify?.Player) return;

      const player = new window.Spotify.Player({
        name: 'MUSICLY Web Player',
        getOAuthToken: async (cb) => {
          try {
            const res = await api.spotifyAuthToken();
            cb(res.accessToken);
          } catch (err) {
            setError(err.message || 'Failed to get Spotify playback token');
          }
        },
        volume: 0.8,
      });

      player.addListener('ready', ({ device_id }) => {
        if (cancelled) return;
        setDeviceId(device_id);
        setReady(true);
        setError(null);
      });

      player.addListener('not_ready', () => {
        if (cancelled) return;
        setReady(false);
      });

      player.addListener('player_state_changed', (state) => {
        if (cancelled || !state) return;
        setIsPlaying(!state.paused);
        setCurrentTime(Math.floor((state.position || 0) / 1000));
        setDuration(Math.floor((state.duration || 0) / 1000));
        if (state.paused && state.position === 0 && state.track_window?.previous_tracks?.length) {
          onEndedRef.current?.();
        }
      });

      player.addListener('account_error', ({ message }) => {
        setError(`Spotify Premium required: ${message}`);
      });

      player.addListener('authentication_error', ({ message }) => {
        setError(`Spotify authentication error: ${message}`);
      });

      player.addListener('initialization_error', ({ message }) => {
        setError(`Spotify SDK initialization error: ${message}`);
      });

      player.connect();
      playerRef.current = player;
    });

    return () => {
      cancelled = true;
      if (playerRef.current) {
        playerRef.current.disconnect();
        playerRef.current = null;
      }
    };
  }, [enabled]);

  // Smoothly advance currentTime while Spotify SDK is playing
  useEffect(() => {
    if (!isPlaying) return undefined;
    const interval = setInterval(() => {
      setCurrentTime((t) => (duration > 0 ? Math.min(duration, t + 1) : t + 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [isPlaying, duration]);

  const playUri = useCallback(
    async (uri) => {
      if (!ready || !deviceId) {
        throw new Error('Spotify Web Playback SDK device is not ready yet.');
      }
      await api.spotifyPlayerPlay(deviceId, uri);
      setIsPlaying(true);
      setError(null);
    },
    [ready, deviceId]
  );

  const togglePlay = useCallback(async () => {
    await playerRef.current?.togglePlay();
  }, []);

  const pause = useCallback(async () => {
    await playerRef.current?.pause();
  }, []);

  const seek = useCallback(async (seconds) => {
    await playerRef.current?.seek(Math.max(0, Math.floor(seconds * 1000)));
    setCurrentTime(seconds);
  }, []);

  const setVolume = useCallback(async (vol) => {
    await playerRef.current?.setVolume(Math.max(0, Math.min(1, vol)));
  }, []);

  return {
    ready,
    deviceId,
    isPlaying,
    currentTime,
    duration,
    error,
    playUri,
    togglePlay,
    pause,
    seek,
    setVolume,
  };
}
