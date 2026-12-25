import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { X, PlusCircle, CheckCircle2, Play, ChevronDown, ChevronUp } from 'lucide-react';
import { usePlayer } from '../../context/PlayerContext';
import { useLibrary } from '../../context/LibraryContext';
import { ARTISTS } from '../../data/mockCatalog';
import { Artwork } from '../music/Artwork';

export function NowPlayingPanel() {
  const {
    currentTrack,
    queue,
    currentIndex,
    isNowPlayingOpen,
    setIsNowPlayingOpen,
    playTrack,
    setIsQueueOpen,
  } = usePlayer();
  const { isLiked, toggleLike, isArtistFollowed, toggleFollowArtist } = useLibrary();
  const [lyricsExpanded, setLyricsExpanded] = useState(false);

  if (!isNowPlayingOpen || !currentTrack) return null;

  const artist = ARTISTS.find((a) => a.id === currentTrack.artistId);
  const liked = isLiked(currentTrack.id);
  const followed = artist ? isArtistFollowed(artist.id) : false;
  const nextUp = queue[(currentIndex + 1) % queue.length];

  return (
    <aside className="hidden w-76 shrink-0 flex-col overflow-hidden rounded-lg bg-[#121212] xl:flex">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3.5">
        <Link
          to={`/album/${currentTrack.albumId}`}
          className="truncate text-sm font-bold text-white hover:underline"
        >
          {currentTrack.album}
        </Link>
        <button
          type="button"
          onClick={() => setIsNowPlayingOpen(false)}
          aria-label="Close Now Playing view"
          className="rounded-full p-1.5 text-[#B3B3B3] transition-colors hover:bg-[#242424] hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4">
        {/* Square Artwork */}
        <motion.div
          key={currentTrack.id}
          initial={{ opacity: 0.75, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2 }}
          className="w-full shrink-0 overflow-hidden rounded-xl"
        >
          <Artwork
            imageUrl={currentTrack.imageUrl}
            gradient={currentTrack.gradient}
            title={currentTrack.title}
            size="md"
            className="rounded-xl"
          />
        </motion.div>

        {/* Track Title + Artist + Add/Liked Button */}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <Link
              to={`/album/${currentTrack.albumId}`}
              className="block truncate text-xl font-bold text-white hover:underline"
            >
              {currentTrack.title}
            </Link>
            <Link
              to={`/artist/${currentTrack.artistId}`}
              className="block truncate text-sm text-[#B3B3B3] hover:text-white hover:underline"
            >
              {currentTrack.artist}
            </Link>
          </div>
          <button
            type="button"
            onClick={() => toggleLike(currentTrack.id)}
            aria-label={liked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
            className={`shrink-0 rounded-full p-1 transition-transform hover:scale-110 cursor-pointer ${
              liked ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
            }`}
          >
            {liked ? (
              <CheckCircle2 className="h-5 w-5 fill-[#1DB954] text-black" />
            ) : (
              <PlusCircle className="h-5 w-5" />
            )}
          </button>
        </div>

        {/* Interactive Lyrics Preview Card */}
        <div className="rounded-xl bg-[#242424] p-3.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-white">Lyrics preview</p>
            <button
              type="button"
              onClick={() => setLyricsExpanded((v) => !v)}
              className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-white/20 cursor-pointer"
            >
              <span>{lyricsExpanded ? 'Collapse' : 'Show lyrics'}</span>
              {lyricsExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>
          </div>
          <p className="mt-2.5 whitespace-pre-line text-sm font-semibold leading-relaxed text-zinc-200">
            {currentTrack.lyricsPreview || 'Lyrics not available for this track.'}
          </p>
          {lyricsExpanded && (
            <p className="mt-2 text-xs leading-relaxed text-[#B3B3B3]">
              ♪ Synchronized full lyrics will appear here when connected to your lyric provider.
            </p>
          )}
        </div>

        {/* About the Artist Card with Follow Button */}
        {artist && (
          <div className="overflow-hidden rounded-xl bg-[#242424]">
            <div className="relative h-28 overflow-hidden">
              <Artwork
                imageUrl={artist.imageUrl}
                gradient={artist.gradient}
                title={artist.name}
                size="md"
                className="h-full w-full rounded-none"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
              <span className="absolute top-3 left-3 text-xs font-bold text-white drop-shadow">
                About the artist
              </span>
            </div>
            <div className="space-y-2 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <Link
                  to={`/artist/${artist.id}`}
                  className="truncate text-sm font-bold text-white hover:underline"
                >
                  {artist.name}
                </Link>
                <button
                  type="button"
                  onClick={() => toggleFollowArtist(artist.id)}
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold transition-colors cursor-pointer ${
                    followed
                      ? 'border-white/30 bg-transparent text-white hover:border-white'
                      : 'border-white bg-transparent text-white hover:scale-105'
                  }`}
                >
                  {followed ? 'Following' : 'Follow'}
                </button>
              </div>
              <p className="text-xs font-medium text-[#B3B3B3]">
                {artist.monthlyListeners} monthly listeners
              </p>
              <p className="line-clamp-3 text-xs leading-relaxed text-[#B3B3B3]">
                {artist.bio}
              </p>
            </div>
          </div>
        )}

        {/* Next in Queue Card */}
        {nextUp && nextUp.id !== currentTrack.id && (
          <div className="rounded-xl bg-[#242424] p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-bold text-white">Next in queue</span>
              <button
                type="button"
                onClick={() => setIsQueueOpen(true)}
                className="text-xs font-semibold text-[#B3B3B3] hover:text-white hover:underline cursor-pointer"
              >
                Open queue
              </button>
            </div>
            <button
              type="button"
              onClick={() => playTrack(nextUp, queue)}
              className="group flex w-full items-center gap-3 rounded-lg p-1.5 text-left transition-colors hover:bg-white/10 cursor-pointer"
            >
              <div className="relative shrink-0">
                <Artwork
                  imageUrl={nextUp.imageUrl}
                  gradient={nextUp.gradient}
                  title={nextUp.title}
                  size="xs"
                />
                <span className="absolute inset-0 hidden items-center justify-center rounded-md bg-black/60 text-white group-hover:flex">
                  <Play className="h-3.5 w-3.5 fill-current" />
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">{nextUp.title}</p>
                <p className="truncate text-[11px] text-[#B3B3B3]">{nextUp.artist}</p>
              </div>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
