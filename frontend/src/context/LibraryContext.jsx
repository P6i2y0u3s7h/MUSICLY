import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { TRACKS, resolveTrackAudio } from '../data/mockCatalog';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import {
  createPlaylistInDb,
  updatePlaylistInDb,
  deletePlaylistInDb,
  addSongToPlaylistInDb,
  removeSongFromPlaylistInDb,
  reorderPlaylistSongsInDb,
  toggleLikedSongInDb,
  recordListeningHistoryInDb,
  uploadPlaylistCover as uploadCoverService,
} from '../services/musicService';

const LibraryContext = createContext(null);

const STORAGE_KEYS = {
  LIKED: 'pulse_liked_tracks',
  PLAYLISTS: 'pulse_user_playlists',
  RECENT: 'pulse_recently_played',
  SAVED_ALBUMS: 'pulse_saved_albums',
  FOLLOWED_ARTISTS: 'pulse_followed_artists',
};

const DEFAULT_PLAYLISTS = [
  {
    id: 'user-pl-1',
    name: 'Midnight Coding',
    description: 'Deep focus synths and ambient grooves',
    gradient: 'from-emerald-500 via-teal-800 to-zinc-950',
    imageUrl: '',
    isPublic: true,
    trackIds: ['track-1', 'track-2', 'track-5'],
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'user-pl-2',
    name: 'Weekend Chill',
    description: 'Laid-back R&B and indie electronic',
    gradient: 'from-violet-500 via-purple-800 to-zinc-950',
    imageUrl: '',
    isPublic: true,
    trackIds: ['track-3', 'track-4', 'track-9'],
    createdAt: '2026-12-10T15:30:00.000Z',
  },
];

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function LibraryProvider({ children }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [likedTrackIds, setLikedTrackIds] = useState(() =>
    readStorage(STORAGE_KEYS.LIKED, ['track-1', 'track-3', 'track-4'])
  );
  const [playlists, setPlaylists] = useState(() =>
    readStorage(STORAGE_KEYS.PLAYLISTS, DEFAULT_PLAYLISTS)
  );
  const [recentlyPlayedIds, setRecentlyPlayedIds] = useState(() =>
    readStorage(STORAGE_KEYS.RECENT, [
      'track-1',
      'track-2',
      'track-3',
      'track-4',
      'track-5',
      'track-6',
      'track-7',
      'track-8',
    ])
  );
  const [savedAlbumIds, setSavedAlbumIds] = useState(() =>
    readStorage(STORAGE_KEYS.SAVED_ALBUMS, ['album-1', 'album-3'])
  );
  const [followedArtistIds, setFollowedArtistIds] = useState(() =>
    readStorage(STORAGE_KEYS.FOLLOWED_ARTISTS, ['artist-1', 'artist-3', 'artist-4'])
  );
  const [actionState, setActionState] = useState({ loading: false, error: null, success: null });

  const notifySuccess = useCallback(
    (message) => {
      showToast(message, 'success');
      setActionState({ loading: false, error: null, success: message });
      setTimeout(() => {
        setActionState((prev) => (prev.success === message ? { ...prev, success: null } : prev));
      }, 2500);
    },
    [showToast]
  );

  const notifyError = useCallback(
    (message) => {
      showToast(message, 'error');
      setActionState({ loading: false, error: message, success: null });
    },
    [showToast]
  );

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LIKED, JSON.stringify(likedTrackIds));
  }, [likedTrackIds]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(playlists));
  }, [playlists]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.RECENT, JSON.stringify(recentlyPlayedIds));
  }, [recentlyPlayedIds]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SAVED_ALBUMS, JSON.stringify(savedAlbumIds));
  }, [savedAlbumIds]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.FOLLOWED_ARTISTS, JSON.stringify(followedArtistIds));
  }, [followedArtistIds]);

  const toggleSaveAlbum = useCallback((albumId) => {
    setSavedAlbumIds((prev) =>
      prev.includes(albumId) ? prev.filter((id) => id !== albumId) : [albumId, ...prev]
    );
  }, []);

  const isAlbumSaved = useCallback(
    (albumId) => savedAlbumIds.includes(albumId),
    [savedAlbumIds]
  );

  const toggleFollowArtist = useCallback((artistId) => {
    setFollowedArtistIds((prev) =>
      prev.includes(artistId) ? prev.filter((id) => id !== artistId) : [artistId, ...prev]
    );
  }, []);

  const isArtistFollowed = useCallback(
    (artistId) => followedArtistIds.includes(artistId),
    [followedArtistIds]
  );

  const toggleLike = useCallback(
    (trackId) => {
      const currentlyLiked = likedTrackIds.includes(trackId);
      setLikedTrackIds((prev) =>
        currentlyLiked ? prev.filter((id) => id !== trackId) : [trackId, ...prev]
      );
      if (user?.id) {
        toggleLikedSongInDb(user.id, trackId, currentlyLiked).catch(() => {});
      }
    },
    [likedTrackIds, user?.id]
  );

  const isLiked = useCallback(
    (trackId) => likedTrackIds.includes(trackId),
    [likedTrackIds]
  );

  const recordPlay = useCallback(
    (trackId) => {
      setRecentlyPlayedIds((prev) => [trackId, ...prev.filter((id) => id !== trackId)].slice(0, 20));
      if (user?.id) {
        recordListeningHistoryInDb(user.id, trackId).catch(() => {});
      }
    },
    [user?.id]
  );

  const createPlaylist = useCallback(
    (name, description = '', isPublic = true) => {
      const gradients = [
        'from-emerald-500 via-teal-800 to-zinc-950',
        'from-rose-500 via-pink-800 to-zinc-950',
        'from-amber-500 via-orange-800 to-zinc-950',
        'from-cyan-500 via-blue-800 to-zinc-950',
        'from-violet-500 via-purple-800 to-zinc-950',
      ];
      const newPlaylist = {
        id: `user-pl-${Date.now()}`,
        name: name.trim() || 'Untitled Playlist',
        description: description.trim() || 'Custom user playlist',
        gradient: gradients[Math.floor(Math.random() * gradients.length)],
        imageUrl: '',
        isPublic,
        trackIds: [],
        createdAt: new Date().toISOString(),
      };
      setPlaylists((prev) => [newPlaylist, ...prev]);
      notifySuccess(`Created "${newPlaylist.name}"`);

      if (user?.id) {
        createPlaylistInDb({
          userId: user.id,
          title: newPlaylist.name,
          description: newPlaylist.description,
        }).catch(() => {});
      }
      return newPlaylist;
    },
    [user?.id, notifySuccess]
  );

  const updatePlaylist = useCallback(
    (playlistId, updates) => {
      setPlaylists((prev) =>
        prev.map((pl) => (pl.id === playlistId ? { ...pl, ...updates } : pl))
      );
      notifySuccess('Playlist updated');
      if (user?.id) {
        updatePlaylistInDb(playlistId, {
          ...(updates.name !== undefined && { title: updates.name }),
          ...(updates.description !== undefined && { description: updates.description }),
          ...(updates.isPublic !== undefined && { is_public: updates.isPublic }),
          ...(updates.imageUrl !== undefined && { cover_url: updates.imageUrl }),
        }).catch(() => {});
      }
    },
    [user?.id, notifySuccess]
  );

  const uploadPlaylistCover = useCallback(
    async (playlistId, file) => {
      try {
        setActionState({ loading: true, error: null, success: null });
        const url = await uploadCoverService(playlistId, file);
        if (url) {
          updatePlaylist(playlistId, { imageUrl: url });
        }
        return url;
      } catch (err) {
        notifyError(err.message || 'Failed to upload playlist cover.');
        return null;
      }
    },
    [updatePlaylist, notifyError]
  );

  const duplicatePlaylist = useCallback(
    (playlistId) => {
      const source = playlists.find((p) => p.id === playlistId);
      if (!source) return null;
      const copy = {
        ...source,
        id: `user-pl-${Date.now()}`,
        name: `${source.name} (Copy)`,
        createdAt: new Date().toISOString(),
      };
      setPlaylists((prev) => [copy, ...prev]);
      notifySuccess(`Duplicated "${source.name}"`);
      return copy;
    },
    [playlists, notifySuccess]
  );

  const addTrackToPlaylist = useCallback(
    (playlistId, trackId) => {
      setPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId || pl.trackIds.includes(trackId)) return pl;
          if (user?.id) {
            addSongToPlaylistInDb(playlistId, trackId, pl.trackIds.length).catch(() => {});
          }
          return { ...pl, trackIds: [...pl.trackIds, trackId] };
        })
      );
      notifySuccess('Added to playlist');
    },
    [user?.id, notifySuccess]
  );

  const removeTrackFromPlaylist = useCallback(
    (playlistId, trackId) => {
      setPlaylists((prev) =>
        prev.map((pl) =>
          pl.id === playlistId
            ? { ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) }
            : pl
        )
      );
      notifySuccess('Removed from playlist');
      if (user?.id) {
        removeSongFromPlaylistInDb(playlistId, trackId).catch(() => {});
      }
    },
    [user?.id, notifySuccess]
  );

  const reorderPlaylistTrack = useCallback(
    (playlistId, fromIndex, toIndex) => {
      setPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          if (toIndex < 0 || toIndex >= pl.trackIds.length) return pl;
          const nextIds = [...pl.trackIds];
          const [moved] = nextIds.splice(fromIndex, 1);
          nextIds.splice(toIndex, 0, moved);
          if (user?.id) {
            reorderPlaylistSongsInDb(playlistId, nextIds).catch(() => {});
          }
          return { ...pl, trackIds: nextIds };
        })
      );
    },
    [user?.id]
  );

  const deletePlaylist = useCallback(
    (playlistId) => {
      setPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
      notifySuccess('Playlist deleted');
      if (user?.id) {
        deletePlaylistInDb(playlistId).catch(() => {});
      }
    },
    [user?.id, notifySuccess]
  );

  const likedTracks = likedTrackIds
    .map((id) => TRACKS.find((t) => t.id === id))
    .filter(Boolean)
    .map(resolveTrackAudio);

  const recentlyPlayedTracks = recentlyPlayedIds
    .map((id) => TRACKS.find((t) => t.id === id))
    .filter(Boolean)
    .map(resolveTrackAudio);

  return (
    <LibraryContext.Provider
      value={{
        likedTrackIds,
        likedTracks,
        toggleLike,
        isLiked,
        playlists,
        createPlaylist,
        updatePlaylist,
        uploadPlaylistCover,
        duplicatePlaylist,
        addTrackToPlaylist,
        removeTrackFromPlaylist,
        reorderPlaylistTrack,
        deletePlaylist,
        recentlyPlayedIds,
        recentlyPlayedTracks,
        recordPlay,
        savedAlbumIds,
        toggleSaveAlbum,
        isAlbumSaved,
        followedArtistIds,
        toggleFollowArtist,
        isArtistFollowed,
        actionState,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  const context = useContext(LibraryContext);
  if (!context) {
    throw new Error('useLibrary must be used within a LibraryProvider');
  }
  return context;
}
