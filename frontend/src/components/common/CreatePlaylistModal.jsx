import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ListMusic } from 'lucide-react';
import { Button } from '../common/Button';
import { useLibrary } from '../../context/LibraryContext';

export function CreatePlaylistModal({ isOpen, onClose, onCreated }) {
  const { createPlaylist } = useLibrary();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const created = createPlaylist(name, description, isPublic);
    setName('');
    setDescription('');
    setIsPublic(true);
    onClose();
    onCreated?.(created);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-white/10 bg-[#181818] p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1DB954]/15 text-[#1DB954]">
                  <ListMusic className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-bold text-white">Create Playlist</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-1.5 text-[#B3B3B3] hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="playlist-name" className="block text-xs font-medium text-[#B3B3B3]">
                  Playlist Name
                </label>
                <input
                  id="playlist-name"
                  type="text"
                  required
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Late Night Synthwave"
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#242424] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#1DB954] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="playlist-desc" className="block text-xs font-medium text-[#B3B3B3]">
                  Description (optional)
                </label>
                <textarea
                  id="playlist-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add an optional description..."
                  className="mt-1.5 w-full resize-none rounded-lg border border-white/10 bg-[#242424] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#1DB954] focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-white/10 bg-[#242424] px-3.5 py-2.5 text-xs text-white">
                <span>Make playlist public</span>
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="h-4 w-4 accent-[#1DB954]"
                />
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Create
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
