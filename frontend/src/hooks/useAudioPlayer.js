import { useRef, useState, useEffect, useCallback } from 'react';

// Module-level singleton guarantees strictly ONE shared HTMLAudioElement
let sharedAudioInstance = null;

export function getSharedAudio() {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioInstance) {
    sharedAudioInstance = new Audio();
    sharedAudioInstance.preload = 'metadata';
  }
  return sharedAudioInstance;
}

/**
 * Reusable HTML5 Audio API hook backed by a single persistent Audio instance.
 */
export function useAudioPlayer({ onEnded } = {}) {
  const audioRef = useRef(getSharedAudio());
  const onEndedRef = useRef(onEnded);
  onEndedRef.current = onEnded;

  const [currentTrack, setCurrentTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    const audio = getSharedAudio();
    if (!audio) return undefined;

    audioRef.current = audio;
    audio.volume = volume;

    const handleLoadStart = () => {
      setIsLoading(true);
      setError(null);
    };
    const handleCanPlay = () => setIsLoading(false);
    const handleWaiting = () => setIsLoading(true);
    const handlePlaying = () => {
      setIsLoading(false);
      setIsPlaying(true);
      setError(null);
    };
    const handlePause = () => setIsPlaying(false);
    const handleTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const handleLoadedMetadata = () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
      setIsLoading(false);
    };
    const handleEnded = () => {
      setIsPlaying(false);
      onEndedRef.current?.();
    };
    const handleError = () => {
      setIsLoading(false);
      setIsPlaying(false);
      setError('Unable to load audio source for this track.');
    };

    audio.addEventListener('loadstart', handleLoadStart);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('playing', handlePlaying);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('loadstart', handleLoadStart);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('playing', handlePlaying);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
    };
  }, []);

  const loadTrack = useCallback((track, autoPlay = true) => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!track?.audioUrl) {
      setCurrentTrack(track || null);
      setIsPlaying(false);
      setIsLoading(false);
      setError('Audio URL is unavailable for this track.');
      return;
    }

    setError(null);
    setCurrentTrack(track);
    setCurrentTime(0);
    setIsLoading(true);
    audio.src = track.audioUrl;
    audio.load();

    if (autoPlay) {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch((err) => {
          setIsLoading(false);
          setIsPlaying(false);
          if (err?.name !== 'AbortError') {
            setError('Playback blocked or audio unavailable.');
          }
        });
      }
    }
  }, []);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;

    if (!audio.src && currentTrack.audioUrl) {
      loadTrack(currentTrack, true);
      return;
    }

    if (audio.paused) {
      audio.play().catch(() => setIsPlaying(false));
    } else {
      audio.pause();
    }
  }, [currentTrack, loadTrack]);

  const seek = useCallback((time) => {
    const audio = audioRef.current;
    if (!audio) return;
    const maxTime = Number.isFinite(audio.duration) ? audio.duration : time;
    const clamped = Math.max(0, Math.min(time, maxTime));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const setVolume = useCallback((nextVolume) => {
    const clamped = Math.max(0, Math.min(1, nextVolume));
    setVolumeState(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
      audioRef.current.muted = clamped === 0;
    }
    setIsMuted(clamped === 0);
  }, []);

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const nextMuted = !audio.muted;
    audio.muted = nextMuted;
    setIsMuted(nextMuted);
  }, []);

  return {
    currentTrack,
    isPlaying,
    isLoading,
    error,
    currentTime,
    duration,
    volume,
    isMuted,
    loadTrack,
    togglePlay,
    seek,
    setVolume,
    toggleMute,
  };
}
