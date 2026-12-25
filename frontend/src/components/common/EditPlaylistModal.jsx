import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Upload, Lock, Globe } from 'lucide-react';
import { Button } from '../common/Button';
import { useLibrary } from '../../context/LibraryContext';

export function EditPlaylistModal({ isOpen, onClose, playlist }) {
  const { updatePlaylist, uploadPlaylistCover, actionState } = useLibrary();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);

  useEffect(() => {
    if (playlist) {
      setName(playlist.name || '');
      setDescription(playlist.description || '');
      setIsPublic(playlist.isPublic !== false);
    }
  }, [playlist]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!playlist || !name.trim()) return;
    updatePlaylist(playlist.id, {
      name: name.trim(),
      description: description.trim(),
      isPublic,
    });
    onClose();
  };

  const handleCoverChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !playlist) return;
    await uploadPlaylistCover(playlist.id, file);
  };

  return (
    <AnimatePresence>
      {isOpen && playlist && (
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
              <h2 className="text-lg font-bold text-white">Edit Playlist Details</h2>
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
              {/* Cover Upload */}
              <div>
                <span className="block text-xs font-medium text-[#B3B3B3]">Playlist Cover</span>
                <label className="mt-1.5 flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-white/20 bg-[#242424] px-3.5 py-2.5 text-xs text-white hover:border-[#1DB954]">
                  <Upload className="h-4 w-4 text-[#1DB954]" />
                  <span>{actionState.loading ? 'Uploading cover...' : 'Upload cover image'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverChange}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label htmlFor="edit-pl-name" className="block text-xs font-medium text-[#B3B3B3]">
                  Name
                </label>
                <input
                  id="edit-pl-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#242424] px-3.5 py-2.5 text-sm text-white focus:border-[#1DB954] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="edit-pl-desc" className="block text-xs font-medium text-[#B3B3B3]">
                  Description
                </label>
                <textarea
                  id="edit-pl-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1.5 w-full resize-none rounded-lg border border-white/10 bg-[#242424] px-3.5 py-2.5 text-sm text-white focus:border-[#1DB954] focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => setIsPublic((p) => !p)}
                className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-[#242424] px-3.5 py-2.5 text-xs text-white cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  {isPublic ? (
                    <Globe className="h-4 w-4 text-[#1DB954]" />
                  ) : (
                    <Lock className="h-4 w-4 text-amber-400" />
                  )}
                  <span>{isPublic ? 'Public playlist' : 'Private playlist'}</span>
                </span>
                <span className="font-semibold text-[#1DB954]">Toggle</span>
              </button>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Save Changes
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
