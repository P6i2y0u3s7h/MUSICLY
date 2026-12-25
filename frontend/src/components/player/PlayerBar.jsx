import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  PlusCircle,
  CheckCircle2,
  Volume2,
  VolumeX,
  ListMusic,
  Maximize2,
  PanelRight,
} from 'lucide-react';
import { usePlayer } from '../../context/PlayerContext';
import { useLibrary } from '../../context/LibraryContext';
import { Artwork } from '../music/Artwork';
import { Tooltip } from '../common/Tooltip';
import { formatTime } from '../../utils/formatTime';

export function PlayerBar() {
  const {
    currentTrack,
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
    isNowPlayingOpen,
    setIsNowPlayingOpen,
    setIsFullScreen,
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
  const liked = currentTrack ? isLiked(currentTrack.id) : false;

  const totalDuration = duration || currentTrack?.duration || 0;
  const progressPct = totalDuration > 0 ? Math.min(100, (currentTime / totalDuration) * 100) : 0;
  const volumePct = (isMuted ? 0 : volume) * 100;

  return (
    <footer className="relative z-30 flex h-16 shrink-0 items-center justify-between gap-2 border-t border-white/10 bg-[#0c1210]/95 px-3 backdrop-blur-xl sm:h-20 sm:gap-4 sm:bg-black/95 sm:px-4">
      {/* Mobile-only top progress bar */}
      <div className="absolute top-0 right-0 left-0 h-0.5 bg-white/15 sm:hidden">
        <div
          className="h-full bg-[#1DB954] transition-all"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Left: Artwork, Song Title, Artist Name, Like Button */}
      <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={() => currentTrack && setIsFullScreen(true)}
          className="shrink-0 cursor-pointer sm:pointer-events-none"
          aria-label="Open full-screen player"
        >
          <motion.div
            key={currentTrack?.id || 'empty'}
            initial={{ opacity: 0.7, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2 }}
          >
            <Artwork
              imageUrl={currentTrack?.imageUrl}
              gradient={currentTrack?.gradient}
              title={currentTrack?.title}
              size="sm"
              className="h-10 w-10 sm:h-12 sm:w-12"
            />
          </motion.div>
        </button>
        <div
          onClick={() => {
            if (window.innerWidth < 640 && currentTrack) setIsFullScreen(true);
          }}
          className="min-w-0 flex-1 cursor-pointer sm:cursor-default"
        >
          <p className="truncate text-xs font-semibold text-white sm:text-sm sm:font-medium">
            {currentTrack?.title || 'Select a track'}
          </p>
          {error ? (
            <p className="truncate text-[11px] text-rose-400 sm:text-xs">{error}</p>
          ) : isLoading ? (
            <p className="truncate text-[11px] text-[#1DB954] sm:text-xs">Loading audio...</p>
          ) : currentTrack ? (
            <Link
              to={`/artist/${currentTrack.artistId}`}
              onClick={(e) => {
                if (window.innerWidth < 640) e.preventDefault();
              }}
              className="block truncate text-[11px] text-[#B3B3B3] hover:text-white hover:underline sm:text-xs"
            >
              {currentTrack.artist}
            </Link>
          ) : (
            <p className="truncate text-xs text-[#B3B3B3]">Ready to play</p>
          )}
        </div>

        {currentTrack && (
          <button
            type="button"
            onClick={() => toggleLike(currentTrack.id)}
            aria-label={liked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform hover:scale-110 cursor-pointer ${
              liked ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
            }`}
          >
            {liked ? (
              <CheckCircle2 className="h-4 w-4 fill-[#1DB954] text-black" />
            ) : (
              <PlusCircle className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Center: Shuffle, Prev, Play/Pause, Next, Repeat + Sleek Spotify Progress Bar */}
      <div className="flex shrink-0 flex-col items-center gap-2 sm:flex-[1.5]">
        <div className="flex items-center gap-1 sm:gap-5">
          <button
            type="button"
            onClick={toggleShuffle}
            aria-label="Toggle shuffle"
            className={`hidden transition-colors sm:inline-flex cursor-pointer ${
              isShuffled ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
            }`}
          >
            <Shuffle className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={prevTrack}
            disabled={!currentTrack}
            aria-label="Previous track"
            className="hidden h-9 w-9 items-center justify-center text-[#B3B3B3] transition-colors hover:text-white disabled:opacity-40 sm:inline-flex cursor-pointer"
          >
            <SkipBack className="h-4 w-4 fill-current" />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            disabled={!currentTrack}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#1ed760] to-[#1DB954] text-black shadow-[0_0_16px_rgba(29,185,84,0.45)] transition-transform hover:scale-105 disabled:opacity-40 sm:h-9 sm:w-9 cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            )}
          </button>

          <button
            type="button"
            onClick={nextTrack}
            disabled={!currentTrack}
            aria-label="Next track"
            className="flex h-9 w-9 items-center justify-center text-[#B3B3B3] transition-colors hover:text-white disabled:opacity-40 cursor-pointer"
          >
            <SkipForward className="h-4 w-4 fill-current" />
          </button>

          <button
            type="button"
            onClick={cycleRepeat}
            aria-label={`Repeat mode: ${repeatMode}`}
            className={`hidden transition-colors sm:inline-flex cursor-pointer ${
              repeatMode !== 'off' ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
            }`}
          >
            {repeatMode === 'one' ? (
              <Repeat1 className="h-4 w-4" />
            ) : (
              <Repeat className="h-4 w-4" />
            )}
          </button>
        </div>

        <div className="hidden w-full max-w-lg items-center gap-2 sm:flex">
          <span className="w-9 text-right text-[11px] tabular-nums text-[#B3B3B3]">
            {formatTime(currentTime)}
          </span>
          <div className="group relative flex h-3 flex-1 items-center">
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full rounded-full bg-white transition-colors group-hover:bg-[#1DB954]"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={totalDuration}
              step={0.1}
              value={currentTime}
              onChange={(e) => seek(Number(e.target.value))}
              disabled={!currentTrack}
              aria-label="Playback progress"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>
          <span className="w-9 text-[11px] tabular-nums text-[#B3B3B3]">
            {formatTime(totalDuration)}
          </span>
        </div>
      </div>

      {/* Right: Now Playing View, Queue, Sleek Volume Bar, Full-screen */}
      <div className="hidden flex-1 items-center justify-end gap-2 sm:flex">
        <Tooltip label="Now Playing view">
          <button
            type="button"
            onClick={() => setIsNowPlayingOpen(!isNowPlayingOpen)}
            aria-label="Toggle Now Playing view"
            className={`hidden rounded-lg p-1.5 transition-colors xl:inline-flex cursor-pointer ${
              isNowPlayingOpen ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
            }`}
          >
            <PanelRight className="h-4 w-4" />
          </button>
        </Tooltip>

        <Tooltip label="Queue">
          <button
            type="button"
            onClick={() => setIsQueueOpen(!isQueueOpen)}
            aria-label="Toggle queue"
            className={`rounded-lg p-1.5 transition-colors cursor-pointer ${
              isQueueOpen ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
            }`}
          >
            <ListMusic className="h-4 w-4" />
          </button>
        </Tooltip>

        <div className="hidden items-center gap-1.5 md:flex">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            className="text-[#B3B3B3] transition-colors hover:text-white cursor-pointer"
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>
          <div className="group relative flex h-3 w-20 items-center">
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full rounded-full bg-white transition-colors group-hover:bg-[#1DB954]"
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
              aria-label="Volume control"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => currentTrack && setIsFullScreen(true)}
          disabled={!currentTrack}
          aria-label="Full-screen player"
          className="rounded-lg p-1.5 text-[#B3B3B3] transition-colors hover:text-white disabled:opacity-40 cursor-pointer"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
      </div>
    </footer>
  );
}
