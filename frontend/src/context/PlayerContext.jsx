import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { useAudioPlayer, getSharedAudio } from '../hooks/useAudioPlayer';
import { useSpotifyPlayer } from '../hooks/useSpotifyPlayer';
import { useLibrary } from './LibraryContext';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { api } from '../services/api';
import { resolveSupabaseAudioUrl } from '../services/musicService';
import { TRACKS, resolveTrackAudio } from '../data/mockCatalog';

const PlayerContext = createContext(null);

function normalizeWords(str = '') {
  return String(str)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1);
}

/**
 * Finds a high-confidence playable Audius match for a Spotify metadata track.
 */
async function findAudiusMatch(spotifyTrack) {
  const query = `${spotifyTrack.title} ${spotifyTrack.artist}`.trim();
  const res = await api.audiusSearch(query, 6).catch(() => ({ tracks: [] }));
  const candidates = (res?.tracks || []).filter((t) => Boolean(t.audioUrl));
  if (candidates.length === 0) return null;

  const targetTitleWords = normalizeWords(spotifyTrack.title);
  const targetArtistWords = normalizeWords(spotifyTrack.artist);

  let best = null;
  let bestScore = 0;

  for (const cand of candidates) {
    const cTitle = normalizeWords(cand.title);
    const cArtist = normalizeWords(cand.artist);

    const titleMatches = targetTitleWords.filter((w) => cTitle.includes(w)).length;
    const artistMatches = targetArtistWords.filter((w) => cArtist.includes(w) || cTitle.includes(w)).length;

    const titleRatio = targetTitleWords.length > 0 ? titleMatches / targetTitleWords.length : 0;
    const score = titleRatio * 10 + artistMatches * 3;

    if (titleRatio >= 0.5 && score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  return best;
}

export function PlayerProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { recordPlay } = useLibrary();
  const { showToast, clearToasts } = useToast();
  const fallbackAttemptRef = useRef(new Set());

  const [queue, setQueue] = useState(() => TRACKS.slice(0, 6).map(resolveTrackAudio));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeProvider, setActiveProvider] = useState('html5'); // 'html5' | 'spotify'
  const [spotifyCurrentTrack, setSpotifyCurrentTrack] = useState(null);
  const [isShuffled, setIsShuffled] = useState(false);
  const [repeatMode, setRepeatMode] = useState('off'); // 'off' | 'all' | 'one'
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [isNowPlayingOpen, setIsNowPlayingOpen] = useState(true);
  const [isFullScreen, setIsFullScreen] = useState(false);

  const [spotifyStatus, setSpotifyStatus] = useState({
    connected: false,
    isPremium: false,
    product: null,
    displayName: null,
  });

  const refreshSpotifyStatus = useCallback(async () => {
    if (!isAuthenticated) {
      setSpotifyStatus({ connected: false, isPremium: false, product: null, displayName: null });
      return;
    }
    try {
      const status = await api.spotifyAuthStatus();
      setSpotifyStatus(status);
    } catch {
      // Backend offline or unauthenticated
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshSpotifyStatus();
  }, [refreshSpotifyStatus]);

  const handleEndedRef = useRef(null);
  const html5Audio = useAudioPlayer({
    onEnded: () => handleEndedRef.current?.(),
  });

  const spotifySdk = useSpotifyPlayer({
    enabled: Boolean(isAuthenticated && spotifyStatus.connected && spotifyStatus.isPremium),
    onTrackEnded: () => handleEndedRef.current?.(),
  });

  const activeTrack =
    activeProvider === 'spotify'
      ? spotifyCurrentTrack
      : html5Audio.currentTrack || queue[0] || null;

  const isPlaying =
    activeProvider === 'spotify' ? spotifySdk.isPlaying : html5Audio.isPlaying;
  const currentTime =
    activeProvider === 'spotify' ? spotifySdk.currentTime : html5Audio.currentTime;
  const duration =
    activeProvider === 'spotify'
      ? spotifySdk.duration || spotifyCurrentTrack?.duration || 0
      : html5Audio.duration;

  const playTrack = useCallback(
    async (track, customQueue = null) => {
      if (!track) return;

      // 1. Direct Spotify Web Playback SDK ONLY when the user has explicitly connected a Premium account
      if (track.provider === 'spotify') {
        const canUseSpotifySdk =
          spotifyStatus.connected && spotifyStatus.isPremium && spotifySdk.ready;

        if (canUseSpotifySdk) {
          getSharedAudio()?.pause();
          setActiveProvider('spotify');
          setSpotifyCurrentTrack(track);

          if (customQueue && customQueue.length > 0) {
            const idx = customQueue.findIndex((t) => t.id === track.id);
            setQueue(customQueue);
            setCurrentIndex(idx >= 0 ? idx : 0);
          }

          try {
            const uri = `spotify:track:${track.externalId || track.id.replace(/^sp-track-/, '')}`;
            await spotifySdk.playUri(uri);
            clearToasts();
            recordPlay(track.id);
          } catch (err) {
            showToast(err.message || 'Unable to start playback for this track.', 'error');
          }
          return;
        }

        // Prevent duplicate simultaneous lookup requests for the same track
        const trackKey = track.id;
        if (fallbackAttemptRef.current.has(trackKey)) return;
        fallbackAttemptRef.current.add(trackKey);

        try {
          // 2. Primary source: check Supabase Database & Storage (`audio-tracks` bucket)
          const supabaseAudioUrl = await resolveSupabaseAudioUrl(track);
          if (supabaseAudioUrl) {
            if (activeProvider === 'spotify') spotifySdk.pause().catch(() => {});
            setActiveProvider('html5');
            const playableTrack = { ...track, audioUrl: supabaseAudioUrl };
            html5Audio.loadTrack(playableTrack, true);
            clearToasts();
            recordPlay(playableTrack.id);
            return;
          }

          // 3. Secondary source: matching playable Audius stream
          const audiusMatch = await findAudiusMatch(track);
          if (audiusMatch) {
            if (activeProvider === 'spotify') spotifySdk.pause().catch(() => {});
            setActiveProvider('html5');
            const hydrated = {
              ...audiusMatch,
              album: track.album || audiusMatch.album,
              imageUrl: audiusMatch.imageUrl || track.imageUrl,
            };
            html5Audio.loadTrack(hydrated, true);
            clearToasts();
            recordPlay(hydrated.id);
            showToast(`Playing "${track.title}" via Audius.`, 'info');
            return;
          }

          // 4. Honest unavailable state (no misleading Spotify nag)
          showToast(
            `No playable audio source is available for "${track.title}". Upload audio to Supabase Storage to play it.`,
            'error'
          );
        } finally {
          setTimeout(() => fallbackAttemptRef.current.delete(trackKey), 1500);
        }
        return;
      }

      // Switching from Spotify SDK -> HTML5 Audio
      if (activeProvider === 'spotify') {
        spotifySdk.pause().catch(() => {});
      }
      setActiveProvider('html5');

      // Ensure a valid audio source exists (direct URL -> Supabase Storage -> local sample WAV)
      const directOrSupabaseUrl = await resolveSupabaseAudioUrl(track);
      const resolved = directOrSupabaseUrl
        ? { ...track, audioUrl: directOrSupabaseUrl }
        : resolveTrackAudio(track);

      if (!resolved?.audioUrl) {
        showToast(`Audio source is unavailable for "${track.title}".`, 'error');
        return;
      }

      if (customQueue && customQueue.length > 0) {
        const resolvedQueue = customQueue.map((t) =>
          t.audioUrl ? t : t.provider === 'spotify' ? t : resolveTrackAudio(t)
        );
        const idx = resolvedQueue.findIndex((t) => t.id === resolved.id);
        setQueue(resolvedQueue);
        setCurrentIndex(idx >= 0 ? idx : 0);
      } else {
        setQueue((prev) => {
          const existingIdx = prev.findIndex((t) => t.id === resolved.id);
          if (existingIdx >= 0) {
            setCurrentIndex(existingIdx);
            return prev;
          }
          const updated = [resolved, ...prev];
          setCurrentIndex(0);
          return updated;
        });
      }
      html5Audio.loadTrack(resolved, true);
      clearToasts();
      recordPlay(resolved.id);
    },
    [activeProvider, spotifyStatus, spotifySdk, html5Audio, recordPlay, showToast, clearToasts]
  );

  const playCollection = useCallback(
    (tracks, startIndex = 0) => {
      if (!tracks || tracks.length === 0) return;
      const safeIdx = Math.max(0, Math.min(startIndex, tracks.length - 1));
      playTrack(tracks[safeIdx], tracks);
    },
    [playTrack]
  );

  const togglePlay = useCallback(() => {
    if (activeProvider === 'spotify') {
      spotifySdk.togglePlay().catch(() => {});
      return;
    }
    if (!html5Audio.currentTrack && activeTrack) {
      playTrack(activeTrack, queue);
      return;
    }
    html5Audio.togglePlay();
  }, [activeProvider, spotifySdk, html5Audio, activeTrack, queue, playTrack]);

  const seek = useCallback(
    (time) => {
      if (activeProvider === 'spotify') {
        spotifySdk.seek(time).catch(() => {});
      } else {
        html5Audio.seek(time);
      }
    },
    [activeProvider, spotifySdk, html5Audio]
  );

  const setVolume = useCallback(
    (vol) => {
      html5Audio.setVolume(vol);
      if (spotifySdk.ready) {
        spotifySdk.setVolume(vol).catch(() => {});
      }
    },
    [html5Audio, spotifySdk]
  );

  const nextTrack = useCallback(
    (fromAutoEnd = false) => {
      if (queue.length === 0) return;

      if (repeatMode === 'one' && activeTrack && fromAutoEnd) {
        playTrack(activeTrack, queue);
        return;
      }

      let nextIdx;
      if (isShuffled && queue.length > 1) {
        do {
          nextIdx = Math.floor(Math.random() * queue.length);
        } while (nextIdx === currentIndex);
      } else {
        nextIdx = currentIndex + 1;
        if (nextIdx >= queue.length) {
          if (repeatMode === 'all' || !fromAutoEnd) {
            nextIdx = 0;
          } else {
            return;
          }
        }
      }

      setCurrentIndex(nextIdx);
      playTrack(queue[nextIdx], queue);
    },
    [queue, currentIndex, isShuffled, repeatMode, activeTrack, playTrack]
  );

  handleEndedRef.current = () => nextTrack(true);

  const prevTrack = useCallback(() => {
    if (queue.length === 0) return;
    if (currentTime > 3) {
      seek(0);
      return;
    }
    const prevIdx = currentIndex - 1 < 0 ? queue.length - 1 : currentIndex - 1;
    setCurrentIndex(prevIdx);
    playTrack(queue[prevIdx], queue);
  }, [queue, currentIndex, currentTime, seek, playTrack]);

  const toggleShuffle = useCallback(() => setIsShuffled((s) => !s), []);

  const cycleRepeat = useCallback(() => {
    setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  const addToQueue = useCallback((track) => {
    const resolved = track.provider === 'spotify' || track.audioUrl ? track : resolveTrackAudio(track);
    setQueue((prev) => [...prev, resolved]);
  }, []);

  const removeFromQueue = useCallback(
    (index) => {
      setQueue((prev) => {
        if (index === currentIndex) return prev;
        const next = prev.filter((_, i) => i !== index);
        if (index < currentIndex) {
          setCurrentIndex((ci) => Math.max(0, ci - 1));
        }
        return next;
      });
    },
    [currentIndex]
  );

  const clearQueue = useCallback(() => {
    setQueue((prev) => {
      const current = prev[currentIndex];
      return current ? [current] : [];
    });
    setCurrentIndex(0);
  }, [currentIndex]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowRight' && e.shiftKey) {
        e.preventDefault();
        nextTrack(false);
      } else if (e.code === 'ArrowLeft' && e.shiftKey) {
        e.preventDefault();
        prevTrack();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        seek(currentTime + 5);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        seek(currentTime - 5);
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        setVolume(html5Audio.volume + 0.1);
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        setVolume(html5Audio.volume - 0.1);
      } else if (e.key.toLowerCase() === 'm') {
        html5Audio.toggleMute();
      } else if (e.key.toLowerCase() === 's') {
        toggleShuffle();
      } else if (e.key.toLowerCase() === 'r') {
        cycleRepeat();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay, nextTrack, prevTrack, seek, currentTime, setVolume, html5Audio, toggleShuffle, cycleRepeat]);

  return (
    <PlayerContext.Provider
      value={{
        currentTrack: activeTrack,
        activeProvider,
        isPlaying,
        isLoading: html5Audio.isLoading,
        error: activeProvider === 'spotify' ? spotifySdk.error : html5Audio.error,
        currentTime,
        duration,
        volume: html5Audio.volume,
        isMuted: html5Audio.isMuted,
        toggleMute: html5Audio.toggleMute,
        spotifyStatus,
        refreshSpotifyStatus,
        spotifySdkReady: spotifySdk.ready,
        queue,
        currentIndex,
        isShuffled,
        repeatMode,
        isQueueOpen,
        setIsQueueOpen,
        isNowPlayingOpen,
        setIsNowPlayingOpen,
        isFullScreen,
        setIsFullScreen,
        playTrack,
        playCollection,
        togglePlay,
        nextTrack: () => nextTrack(false),
        prevTrack,
        seek,
        setVolume,
        toggleShuffle,
        cycleRepeat,
        addToQueue,
        removeFromQueue,
        clearQueue,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const context = useContext(PlayerContext);
  if (!context) {
    throw new Error('usePlayer must be used within a PlayerProvider');
  }
  return context;
}
