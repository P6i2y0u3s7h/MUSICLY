import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Pause, Heart, Plus, ListPlus, Trash2, Check } from 'lucide-react';
import { Artwork } from './Artwork';
import { ProviderBadge } from './ProviderBadge';
import { formatTime } from '../../utils/formatTime';
import { usePlayer } from '../../context/PlayerContext';
import { useLibrary } from '../../context/LibraryContext';

export function TrackRow({
  track,
  index,
  collection = null,
  onRemoveFromPlaylist = null,
}) {
  const { currentTrack, isPlaying, playTrack, togglePlay, addToQueue } = usePlayer();
  const { isLiked, toggleLike, playlists, addTrackToPlaylist } = useLibrary();
  const [menuOpen, setMenuOpen] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const isActive = currentTrack?.id === track.id;
  const liked = isLiked(track.id);

  const handlePlay = () => {
    if (isActive) {
      togglePlay();
    } else {
      playTrack(track, collection);
    }
  };

  return (
    <div
      className={`group relative flex items-center gap-2 rounded-lg px-2 py-2 transition-colors hover:bg-[#242424] sm:gap-3 sm:px-3 ${
        isActive ? 'bg-[#242424]/80' : ''
      }`}
    >
      {/* Index / Play toggle */}
      <button
        type="button"
        onClick={handlePlay}
        aria-label={isActive && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
        className="hidden w-6 shrink-0 items-center justify-center text-sm text-[#B3B3B3] min-[380px]:flex sm:w-7 cursor-pointer"
      >
        <span className={`group-hover:hidden ${isActive ? 'text-[#1DB954] font-semibold' : ''}`}>
          {isActive && isPlaying ? '▶' : index + 1}
        </span>
        <span className="hidden text-white group-hover:inline-flex">
          {isActive && isPlaying ? (
            <Pause className="h-4 w-4 fill-current text-[#1DB954]" />
          ) : (
            <Play className="h-4 w-4 fill-current" />
          )}
        </span>
      </button>

      {/* Artwork & Title */}
      <Artwork imageUrl={track.imageUrl} gradient={track.gradient} title={track.title} size="xs" />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePlay}
            className={`block max-w-full truncate text-left text-sm font-medium cursor-pointer ${
              isActive ? 'text-[#1DB954]' : 'text-white'
            }`}
          >
            {track.title}
          </button>
          <ProviderBadge provider={track.provider} />
        </div>
        <Link
          to={`/artist/${track.artistId}`}
          className="block truncate text-xs text-[#B3B3B3] hover:text-white hover:underline"
        >
          {track.artist}
        </Link>
      </div>

      {/* Album (hidden on small screens) */}
      <span className="hidden flex-1 truncate text-xs text-[#B3B3B3] md:block">
        {track.album}
      </span>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => toggleLike(track.id)}
          aria-label={liked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
          className={`rounded-full p-1.5 transition-transform hover:scale-110 cursor-pointer ${
            liked ? 'text-[#1DB954]' : 'text-[#B3B3B3] opacity-70 hover:opacity-100 hover:text-white'
          }`}
        >
          <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Track options"
            className="rounded-full p-1.5 text-[#B3B3B3] hover:bg-white/10 hover:text-white cursor-pointer"
          >
            {addedFeedback ? <Check className="h-4 w-4 text-[#1DB954]" /> : <Plus className="h-4 w-4" />}
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setMenuOpen(false)}
                aria-hidden="true"
              />
              <div className="absolute right-0 bottom-full z-30 mb-1 w-52 rounded-xl border border-white/10 bg-[#242424] p-1.5 shadow-2xl">
                <button
                  type="button"
                  onClick={() => {
                    addToQueue(track);
                    setMenuOpen(false);
                    setAddedFeedback(true);
                    setTimeout(() => setAddedFeedback(false), 1200);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-white hover:bg-white/10 cursor-pointer"
                >
                  <ListPlus className="h-4 w-4 text-[#B3B3B3]" />
                  <span>Add to Queue</span>
                </button>

                <div className="my-1 border-t border-white/10" />
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#B3B3B3]">
                  Add to Playlist
                </p>
                {playlists.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => {
                      addTrackToPlaylist(pl.id, track.id);
                      setMenuOpen(false);
                      setAddedFeedback(true);
                      setTimeout(() => setAddedFeedback(false), 1200);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-zinc-200 hover:bg-white/10 cursor-pointer"
                  >
                    <span className="truncate">{pl.name}</span>
                  </button>
                ))}

                {onRemoveFromPlaylist && (
                  <>
                    <div className="my-1 border-t border-white/10" />
                    <button
                      type="button"
                      onClick={() => {
                        onRemoveFromPlaylist(track.id);
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-rose-400 hover:bg-white/10 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Remove from Playlist</span>
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>

        <span className="w-10 text-right text-xs tabular-nums text-[#B3B3B3]">
          {formatTime(track.duration)}
        </span>
      </div>
    </div>
  );
}
