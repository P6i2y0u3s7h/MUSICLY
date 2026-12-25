import { motion, AnimatePresence } from 'framer-motion';
import { X, Play, Trash2 } from 'lucide-react';
import { usePlayer } from '../../context/PlayerContext';
import { Artwork } from '../music/Artwork';

export function QueueDrawer() {
  const {
    isQueueOpen,
    setIsQueueOpen,
    queue,
    currentIndex,
    currentTrack,
    playTrack,
    removeFromQueue,
    clearQueue,
  } = usePlayer();

  return (
    <AnimatePresence>
      {isQueueOpen && (
        <motion.aside
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          className="fixed inset-y-0 right-0 bottom-0 z-40 flex w-full max-w-full flex-col border-l border-white/10 bg-[#121212] shadow-2xl sm:bottom-20 sm:w-80"
        >
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
            <h2 className="text-sm font-bold text-white">Play Queue</h2>
            <button
              type="button"
              onClick={() => setIsQueueOpen(false)}
              className="rounded-full p-1.5 text-[#B3B3B3] hover:bg-[#242424] hover:text-white cursor-pointer"
              aria-label="Close queue"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            {currentTrack && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                  Now Playing
                </p>
                <div className="flex items-center gap-3 rounded-lg bg-[#242424] p-2.5">
                  <Artwork imageUrl={currentTrack.imageUrl} gradient={currentTrack.gradient} title={currentTrack.title} size="xs" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#1DB954]">
                      {currentTrack.title}
                    </p>
                    <p className="truncate text-xs text-[#B3B3B3]">{currentTrack.artist}</p>
                  </div>
                </div>
              </div>
            )}

            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#B3B3B3]">
                  Next in Queue ({queue.length})
                </p>
                {queue.length > 1 && (
                  <button
                    type="button"
                    onClick={clearQueue}
                    className="text-xs font-semibold text-[#B3B3B3] hover:text-rose-400 cursor-pointer"
                  >
                    Clear queue
                  </button>
                )}
              </div>
              <div className="space-y-1">
                {queue.map((track, idx) => {
                  const isCurrent = idx === currentIndex && currentTrack?.id === track.id;
                  return (
                    <div
                      key={`${track.id}-${idx}`}
                      className="group flex items-center gap-2.5 rounded-lg p-2 hover:bg-[#181818]"
                    >
                      <button
                        type="button"
                        onClick={() => playTrack(track, queue)}
                        className="relative flex shrink-0 items-center justify-center cursor-pointer"
                        aria-label={`Play ${track.title}`}
                      >
                        <Artwork imageUrl={track.imageUrl} gradient={track.gradient} title={track.title} size="xs" />
                        <span className="absolute inset-0 hidden items-center justify-center rounded-lg bg-black/60 text-white group-hover:flex">
                          <Play className="h-4 w-4 fill-current" />
                        </span>
                      </button>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-xs font-medium ${
                            isCurrent ? 'text-[#1DB954]' : 'text-white'
                          }`}
                        >
                          {track.title}
                        </p>
                        <p className="truncate text-[11px] text-[#B3B3B3]">{track.artist}</p>
                      </div>

                      {!isCurrent && (
                        <button
                          type="button"
                          onClick={() => removeFromQueue(idx)}
                          aria-label={`Remove ${track.title} from queue`}
                          className="rounded p-1 text-[#B3B3B3] opacity-0 transition-opacity hover:text-rose-400 group-hover:opacity-100 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
