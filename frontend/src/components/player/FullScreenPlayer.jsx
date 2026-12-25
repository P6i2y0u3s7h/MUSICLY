import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown,
  Cast,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Heart,
  Volume2,
  VolumeX,
  ListMusic,
  SlidersHorizontal,
  MoreHorizontal,
  Disc3,
  User,
  Copy,
  Check,
} from 'lucide-react';
import { usePlayer } from '../../context/PlayerContext';
import { useLibrary } from '../../context/LibraryContext';
import { useToast } from '../../context/ToastContext';
import { Artwork } from '../music/Artwork';
import { ProviderBadge } from '../music/ProviderBadge';
import { formatTime } from '../../utils/formatTime';

const PARTICLES = [
  { id: 1, left: '8%', size: 4, delay: 0, dur: 9 },
  { id: 2, left: '16%', size: 3, delay: 1.8, dur: 11 },
  { id: 3, left: '25%', size: 5, delay: 0.7, dur: 10 },
  { id: 4, left: '34%', size: 3, delay: 2.5, dur: 12 },
  { id: 5, left: '46%', size: 4, delay: 1.2, dur: 9.5 },
  { id: 6, left: '58%', size: 3, delay: 0.4, dur: 11.5 },
  { id: 7, left: '67%', size: 5, delay: 2.1, dur: 10.5 },
  { id: 8, left: '76%', size: 3, delay: 1.0, dur: 13 },
  { id: 9, left: '84%', size: 4, delay: 2.8, dur: 9 },
  { id: 10, left: '92%', size: 3, delay: 0.2, dur: 12 },
];

const WAVE_BARS = [0.4, 0.75, 1, 0.6, 0.85, 0.5, 0.9, 0.65, 0.45, 0.8, 0.55, 0.7];
const EQ_PRESETS = ['Flat', 'Bass Boost', 'Vocal', 'Electronic'];

function MiniWaveform({ isPlaying }) {
  return (
    <div className="flex h-3.5 items-end gap-[2px]" aria-hidden="true">
      {[0.6, 1, 0.75, 0.9].map((h, i) => (
        <motion.span
          key={i}
          className="w-[2.5px] rounded-full bg-[#1DB954]"
          animate={
            isPlaying
              ? { height: [`${h * 45}%`, `${h * 100}%`, `${h * 35}%`] }
              : { height: '28%' }
          }
          transition={{
            duration: 0.75 + i * 0.14,
            repeat: Infinity,
            repeatType: 'mirror',
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
}

export function FullScreenPlayer() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const {
    isFullScreen,
    setIsFullScreen,
    currentTrack,
    activeProvider,
    isPlaying,
    isLoading,
    error,
    currentTime,
    duration,
    volume,
    isMuted,
    isShuffled,
    repeatMode,
    isQueueOpen,
    setIsQueueOpen,
    spotifyStatus,
    togglePlay,
    nextTrack,
    prevTrack,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
  } = usePlayer();
  const { isLiked, toggleLike } = useLibrary();

  const [browserFs, setBrowserFs] = useState(false);
  const [hoverTime, setHoverTime] = useState(null);
  const [hoverPct, setHoverPct] = useState(0);
  const [openMenu, setOpenMenu] = useState(null); // 'cast' | 'eq' | 'more' | null
  const [eqPreset, setEqPreset] = useState('Flat');
  const [copied, setCopied] = useState(false);

  const progressTrackRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const onFsChange = () => setBrowserFs(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!isFullScreen) setOpenMenu(null);
  }, [isFullScreen]);

  const liked = currentTrack ? isLiked(currentTrack.id) : false;
  const totalDuration = duration || currentTrack?.duration || 0;
  const progressPct = totalDuration > 0 ? Math.min(100, (currentTime / totalDuration) * 100) : 0;
  const volumePct = (isMuted ? 0 : volume) * 100;

  const handleToggleBrowserFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await containerRef.current?.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      showToast('Fullscreen mode is not supported in this browser view.', 'error');
    }
  };

  const handleProgressHover = (e) => {
    const rect = progressTrackRef.current?.getBoundingClientRect();
    if (!rect || !totalDuration) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverPct(ratio * 100);
    setHoverTime(ratio * totalDuration);
  };

  const handleCopyTrack = async () => {
    if (!currentTrack) return;
    try {
      await navigator.clipboard.writeText(`${currentTrack.title} — ${currentTrack.artist}`);
      setCopied(true);
      showToast('Copied track info to clipboard');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Could not copy track info.', 'error');
    }
    setOpenMenu(null);
  };

  const toggleMenu = (name) => setOpenMenu((prev) => (prev === name ? null : name));

  return (
    <AnimatePresence>
      {isFullScreen && currentTrack && (
        <motion.div
          ref={containerRef}
          initial={{ opacity: 0, y: 36, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 36, scale: 0.98 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 flex flex-col justify-between overflow-x-hidden overflow-y-auto bg-[#030706] text-white"
        >
          {/* Dynamic Ambient Liquid-Glass Background */}
          <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
            <AnimatePresence mode="wait">
              {currentTrack.imageUrl && (
                <motion.img
                  key={`bg-${currentTrack.id}`}
                  src={currentTrack.imageUrl}
                  alt=""
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.24 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.8 }}
                  className="h-full w-full scale-125 object-cover blur-[90px] saturate-150"
                />
              )}
            </AnimatePresence>

            {/* Dark teal & emerald atmospheric wash */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#06231c]/85 via-[#040d0c]/88 to-[#020405]/95" />

            {/* Ambient breathing glows: emerald, cyan, subtle purple */}
            <motion.div
              animate={{ scale: [1, 1.12, 1], opacity: [0.35, 0.5, 0.35] }}
              transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#1DB954]/25 blur-[110px] sm:h-[28rem] sm:w-[28rem]"
            />
            <motion.div
              animate={{ scale: [1, 1.15, 1], opacity: [0.22, 0.36, 0.22] }}
              transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
              className="absolute top-1/3 -right-28 h-80 w-80 rounded-full bg-cyan-400/20 blur-[120px] sm:h-[26rem] sm:w-[26rem]"
            />
            <motion.div
              animate={{ scale: [1, 1.1, 1], opacity: [0.16, 0.28, 0.16] }}
              transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
              className="absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-purple-500/20 blur-[120px] sm:h-[24rem] sm:w-[24rem]"
            />

            {/* Subtle floating particles */}
            {PARTICLES.map((p) => (
              <motion.span
                key={p.id}
                style={{ left: p.left, width: p.size, height: p.size }}
                className="absolute bottom-0 rounded-full bg-[#1DB954]/45 shadow-[0_0_8px_rgba(29,185,84,0.8)]"
                animate={{
                  y: [0, -520, -680],
                  opacity: [0, 0.7, 0],
                }}
                transition={{
                  duration: p.dur,
                  repeat: Infinity,
                  delay: p.delay,
                  ease: 'linear',
                }}
              />
            ))}
          </div>

          {/* Click-outside backdrop for header/footer popovers */}
          {openMenu && (
            <div
              className="fixed inset-0 z-20"
              onClick={() => setOpenMenu(null)}
              aria-hidden="true"
            />
          )}

          {/* Main Content Wrapper */}
          <div className="relative z-10 mx-auto flex min-h-full w-full max-w-4xl flex-col justify-between gap-4 px-4 py-4 sm:gap-6 sm:px-8 sm:py-6">
            {/* 1. HEADER SECTION */}
            <header className="flex items-center justify-between gap-2">
              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => setIsFullScreen(false)}
                aria-label="Minimize player"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white backdrop-blur-xl transition-colors hover:border-[#1DB954]/40 hover:bg-white/15 cursor-pointer"
              >
                <ChevronDown className="h-5 w-5" />
              </motion.button>

              <div className="flex min-w-0 flex-col items-center text-center">
                <div className="flex items-center gap-2">
                  <MiniWaveform isPlaying={isPlaying} />
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-300/90 sm:text-[11px]">
                    Playing From
                  </p>
                </div>
                <p className="mt-0.5 max-w-[180px] truncate text-xs font-semibold text-white sm:max-w-xs sm:text-sm">
                  {currentTrack.album || 'MUSICLY Library'}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {/* Cast / Device button */}
                <div className="relative">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => toggleMenu('cast')}
                    aria-label="Playback device"
                    className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-xl transition-colors cursor-pointer ${
                      openMenu === 'cast'
                        ? 'border-[#1DB954]/60 bg-[#1DB954]/20 text-[#1DB954]'
                        : 'border-white/15 bg-white/[0.06] text-white hover:bg-white/15'
                    }`}
                  >
                    <Cast className="h-4 w-4" />
                  </motion.button>

                  <AnimatePresence>
                    {openMenu === 'cast' && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.95 }}
                        className="absolute right-0 z-30 mt-2 w-60 rounded-2xl border border-white/15 bg-[#0b1512]/95 p-3 shadow-2xl backdrop-blur-2xl"
                      >
                        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                          Active Output Device
                        </p>
                        <div className="mt-2 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between rounded-xl bg-[#1DB954]/15 px-3 py-2 text-white">
                            <span className="font-semibold">
                              {activeProvider === 'spotify' ? 'Spotify Web SDK' : 'MUSICLY HTML5 Audio'}
                            </span>
                            <span className="h-2 w-2 rounded-full bg-[#1DB954] shadow-[0_0_8px_#1DB954]" />
                          </div>
                          <p className="px-2 pt-1 text-[11px] text-[#B3B3B3]">
                            {spotifyStatus.connected
                              ? `Spotify: ${spotifyStatus.displayName} (${spotifyStatus.product})`
                              : 'Spotify not connected — using HTML5 / Audius stream'}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Browser Fullscreen button */}
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={handleToggleBrowserFullscreen}
                  aria-label={browserFs ? 'Exit browser fullscreen' : 'Enter browser fullscreen'}
                  className="hidden h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white backdrop-blur-xl transition-colors hover:border-[#1DB954]/40 hover:bg-white/15 sm:flex cursor-pointer"
                >
                  {browserFs ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </motion.button>
              </div>
            </header>

            {/* 2. ALBUM ARTWORK STAGE + SONG INFO */}
            <div className="flex flex-1 flex-col items-center justify-center py-2">
              <div className="relative flex items-center justify-center">
                {/* Animated waveform bars behind the artwork */}
                <div
                  className="pointer-events-none absolute -inset-x-6 flex h-3/5 items-center justify-between gap-1.5 opacity-45 sm:-inset-x-12"
                  aria-hidden="true"
                >
                  {WAVE_BARS.map((scale, i) => (
                    <motion.span
                      key={i}
                      className="w-1.5 rounded-full bg-gradient-to-t from-[#1DB954] via-cyan-300 to-purple-400"
                      animate={
                        isPlaying
                          ? {
                              height: [`${scale * 35}%`, `${scale * 100}%`, `${scale * 28}%`],
                              opacity: [0.35, 0.9, 0.35],
                            }
                          : { height: `${scale * 22}%`, opacity: 0.25 }
                      }
                      transition={{
                        duration: 0.9 + (i % 4) * 0.2,
                        repeat: Infinity,
                        repeatType: 'mirror',
                        ease: 'easeInOut',
                        delay: i * 0.06,
                      }}
                    />
                  ))}
                </div>

                {/* Floating Neon-Glow Artwork Frame */}
                <motion.div
                  animate={
                    isPlaying
                      ? { y: [0, -8, 0], scale: 1 }
                      : { y: 0, scale: 0.96 }
                  }
                  transition={
                    isPlaying
                      ? { y: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }, scale: { duration: 0.35 } }
                      : { duration: 0.35 }
                  }
                  className="relative rounded-[26px] bg-gradient-to-br from-[#1DB954] via-cyan-400/70 to-purple-500/50 p-[2px] shadow-[0_24px_70px_rgba(0,0,0,0.85),0_0_42px_rgba(29,185,84,0.32)]"
                >
                  <div className="overflow-hidden rounded-[24px] bg-[#0a0f0e]">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={currentTrack.id}
                        initial={{ opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 1.04 }}
                        transition={{ duration: 0.35, ease: 'easeOut' }}
                      >
                        <Artwork
                          imageUrl={currentTrack.imageUrl}
                          gradient={currentTrack.gradient}
                          title={currentTrack.title}
                          size="xl"
                          className="h-56 w-56 rounded-[24px] min-[390px]:h-64 min-[390px]:w-64 sm:h-72 sm:w-72 md:h-80 md:w-80"
                        />
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </motion.div>
              </div>

              {/* Song Information */}
              <div className="mt-7 flex w-full max-w-lg items-center justify-between gap-4 px-1 sm:mt-8">
                <div className="min-w-0 flex-1 text-left">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                      {currentTrack.title}
                    </h2>
                    <ProviderBadge provider={currentTrack.provider} />
                  </div>
                  <p className="mt-1 truncate text-sm font-medium text-emerald-100/70 sm:text-base">
                    {currentTrack.artist}
                  </p>
                  {error ? (
                    <p className="mt-1 text-xs text-rose-400">{error}</p>
                  ) : isLoading ? (
                    <p className="mt-1 text-xs text-[#1DB954]">Loading audio stream...</p>
                  ) : null}
                </div>

                {/* Animated Neon Heart Button */}
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.12 }}
                  whileTap={{ scale: 0.85 }}
                  onClick={() => toggleLike(currentTrack.id)}
                  aria-label={liked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border backdrop-blur-xl transition-all cursor-pointer ${
                    liked
                      ? 'border-[#1DB954]/60 bg-[#1DB954]/15 text-[#1DB954] shadow-[0_0_20px_rgba(29,185,84,0.45)]'
                      : 'border-white/15 bg-white/[0.06] text-white/80 hover:text-white'
                  }`}
                >
                  <motion.span
                    key={liked ? 'liked' : 'unliked'}
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                  >
                    <Heart className={`h-5 w-5 ${liked ? 'fill-[#1DB954]' : ''}`} />
                  </motion.span>
                </motion.button>
              </div>
            </div>

            {/* 3. PROGRESS BAR + 5 MAIN CONTROLS + FLOATING GLASS PANEL */}
            <div className="mx-auto w-full max-w-lg space-y-5 pb-2 sm:space-y-6">
              {/* Interactive Neon Progress Bar */}
              <div className="space-y-2">
                <div
                  ref={progressTrackRef}
                  onMouseMove={handleProgressHover}
                  onMouseLeave={() => setHoverTime(null)}
                  className="group relative flex h-5 items-center"
                >
                  {hoverTime !== null && (
                    <span
                      style={{ left: `${hoverPct}%` }}
                      className="pointer-events-none absolute -top-7 -translate-x-1/2 rounded-md border border-[#1DB954]/40 bg-[#081511]/95 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-emerald-200 shadow-lg backdrop-blur-md"
                    >
                      {formatTime(hoverTime)}
                    </span>
                  )}

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#1DB954] via-[#1ed760] to-cyan-300 shadow-[0_0_12px_rgba(29,185,84,0.85)] transition-[width] duration-100"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>

                  {/* Glowing Circular Thumb */}
                  <span
                    style={{ left: `${progressPct}%` }}
                    className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-white shadow-[0_0_12px_#1DB954,0_0_4px_#ffffff] transition-transform group-hover:scale-125"
                  />

                  <input
                    type="range"
                    min={0}
                    max={totalDuration}
                    step={0.1}
                    value={currentTime}
                    onChange={(e) => seek(Number(e.target.value))}
                    aria-label="Seek audio"
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-medium tabular-nums text-[#B3B3B3]">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(totalDuration)}</span>
                </div>
              </div>

              {/* Five Main Playback Controls */}
              <div className="flex items-center justify-center gap-4 sm:gap-7">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.12 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={toggleShuffle}
                  aria-label="Toggle shuffle"
                  className={`relative flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-lg transition-all cursor-pointer ${
                    isShuffled
                      ? 'border-[#1DB954]/50 bg-[#1DB954]/15 text-[#1DB954] shadow-[0_0_16px_rgba(29,185,84,0.45)]'
                      : 'border-transparent bg-white/[0.04] text-white/75 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Shuffle className="h-5 w-5" />
                  {isShuffled && (
                    <span className="absolute -bottom-1.5 h-1 w-1 rounded-full bg-[#1DB954] shadow-[0_0_6px_#1DB954]" />
                  )}
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={prevTrack}
                  aria-label="Previous track"
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white backdrop-blur-lg transition-colors hover:bg-white/15 cursor-pointer"
                >
                  <SkipBack className="h-5 w-5 fill-current" />
                </motion.button>

                {/* Large Neon Green Play/Pause Button */}
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.07 }}
                  whileTap={{ scale: 0.93 }}
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#1ed760] to-[#1DB954] text-black shadow-[0_0_32px_rgba(29,185,84,0.65),inset_0_1px_2px_rgba(255,255,255,0.6)] ring-4 ring-white/10 transition-shadow hover:shadow-[0_0_44px_rgba(29,185,84,0.85)] sm:h-[72px] sm:w-[72px] cursor-pointer"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={isPlaying ? 'pause' : 'play'}
                      initial={{ scale: 0.65, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.65, opacity: 0 }}
                      transition={{ duration: 0.14 }}
                      className="flex items-center justify-center"
                    >
                      {isPlaying ? (
                        <Pause className="h-7 w-7 fill-current" />
                      ) : (
                        <Play className="ml-1 h-7 w-7 fill-current" />
                      )}
                    </motion.span>
                  </AnimatePresence>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={nextTrack}
                  aria-label="Next track"
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white backdrop-blur-lg transition-colors hover:bg-white/15 cursor-pointer"
                >
                  <SkipForward className="h-5 w-5 fill-current" />
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.12 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={cycleRepeat}
                  aria-label={`Repeat mode: ${repeatMode}`}
                  className={`relative flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-lg transition-all cursor-pointer ${
                    repeatMode !== 'off'
                      ? 'border-[#1DB954]/50 bg-[#1DB954]/15 text-[#1DB954] shadow-[0_0_16px_rgba(29,185,84,0.45)]'
                      : 'border-transparent bg-white/[0.04] text-white/75 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {repeatMode === 'one' ? (
                    <Repeat1 className="h-5 w-5" />
                  ) : (
                    <Repeat className="h-5 w-5" />
                  )}
                  {repeatMode !== 'off' && (
                    <span className="absolute -bottom-1.5 h-1 w-1 rounded-full bg-[#1DB954] shadow-[0_0_6px_#1DB954]" />
                  )}
                </motion.button>
              </div>

              {/* Floating Bottom Liquid Glass Control Panel */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.3 }}
                className="relative flex items-center justify-between gap-3 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2.5 shadow-[0_8px_32px_rgba(0,0,0,0.55),0_0_24px_rgba(29,185,84,0.12)] backdrop-blur-2xl sm:px-5"
              >
                {/* Volume Control */}
                <div className="flex flex-1 items-center gap-2.5">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                    className="text-white/80 transition-colors hover:text-[#1DB954] cursor-pointer"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                  <div className="group relative flex h-4 max-w-[120px] flex-1 items-center">
                    <div className="h-1 w-full overflow-hidden rounded-full bg-white/20">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#1DB954] to-cyan-300 transition-colors"
                        style={{ width: `${volumePct}%` }}
                      />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={isMuted ? 0 : volume}
                      onChange={(e) => setVolume(Number(e.target.value))}
                      aria-label="Volume"
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                  </div>
                </div>

                {/* Right Glass Actions: Queue, Equalizer, More */}
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsQueueOpen(!isQueueOpen);
                      setIsFullScreen(false);
                    }}
                    aria-label="Open queue"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-[#1DB954] cursor-pointer"
                  >
                    <ListMusic className="h-4 w-4" />
                  </button>

                  {/* Equalizer Popover */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => toggleMenu('eq')}
                      aria-label="Equalizer presets"
                      className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors cursor-pointer ${
                        openMenu === 'eq'
                          ? 'bg-[#1DB954]/20 text-[#1DB954]'
                          : 'text-white/80 hover:bg-white/10 hover:text-[#1DB954]'
                      }`}
                    >
                      <SlidersHorizontal className="h-4 w-4" />
                    </button>

                    <AnimatePresence>
                      {openMenu === 'eq' && (
                        <motion.div
                          initial={{ opacity: 0, y: 8, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 8, scale: 0.95 }}
                          className="absolute right-0 bottom-full z-30 mb-3 w-44 rounded-2xl border border-white/15 bg-[#0b1512]/95 p-2 shadow-2xl backdrop-blur-2xl"
                        >
                          <p className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                            Equalizer
                          </p>
                          {EQ_PRESETS.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => {
                                setEqPreset(preset);
                                showToast(`EQ preset: ${preset}`);
                                setOpenMenu(null);
                              }}
                              className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                                eqPreset === preset
                                  ? 'bg-[#1DB954]/20 font-semibold text-[#1DB954]'
                                  : 'text-zinc-200 hover:bg-white/10'
                              }`}
                            >
                              <span>{preset}</span>
                              {eqPreset === preset && <Check className="h-3.5 w-3.5" />}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* More Options Popover */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => toggleMenu('more')}
                      aria-label="More options"
                      className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors cursor-pointer ${
                        openMenu === 'more'
                          ? 'bg-[#1DB954]/20 text-[#1DB954]'
                          : 'text-white/80 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>

                    <AnimatePresence>
                      {openMenu === 'more' && (
                        <motion.div
                          initial={{ opacity: 0, y: 8, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 8, scale: 0.95 }}
                          className="absolute right-0 bottom-full z-30 mb-3 w-48 rounded-2xl border border-white/15 bg-[#0b1512]/95 p-1.5 shadow-2xl backdrop-blur-2xl"
                        >
                          {currentTrack.albumId && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsFullScreen(false);
                                navigate(`/album/${currentTrack.albumId}`);
                              }}
                              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs text-white hover:bg-white/10 cursor-pointer"
                            >
                              <Disc3 className="h-4 w-4 text-[#B3B3B3]" />
                              <span>Go to Album</span>
                            </button>
                          )}
                          {currentTrack.artistId && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsFullScreen(false);
                                navigate(`/artist/${currentTrack.artistId}`);
                              }}
                              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs text-white hover:bg-white/10 cursor-pointer"
                            >
                              <User className="h-4 w-4 text-[#B3B3B3]" />
                              <span>Go to Artist</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleCopyTrack}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs text-white hover:bg-white/10 cursor-pointer"
                          >
                            {copied ? (
                              <Check className="h-4 w-4 text-[#1DB954]" />
                            ) : (
                              <Copy className="h-4 w-4 text-[#B3B3B3]" />
                            )}
                            <span>Copy Track Info</span>
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
