import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Play,
  Shuffle,
  Trash2,
  Pencil,
  Copy,
  Share2,
  Check,
  Globe,
  Lock,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { FEATURED_PLAYLISTS, TRACKS, resolveTrackAudio } from '../data/mockCatalog';
import { api } from '../services/api';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { useAuth } from '../context/AuthContext';
import { Artwork } from '../components/music/Artwork';
import { TrackRow } from '../components/music/TrackRow';
import { Button } from '../components/common/Button';
import { PageTransition } from '../components/common/PageTransition';
import { EditPlaylistModal } from '../components/common/EditPlaylistModal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

export function PlaylistDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    playlists,
    removeTrackFromPlaylist,
    reorderPlaylistTrack,
    deletePlaylist,
    duplicatePlaylist,
    addTrackToPlaylist,
    actionState,
  } = useLibrary();
  const { playCollection } = usePlayer();

  const [editOpen, setEditOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const isSpotifyId = id?.startsWith('sp-playlist-');
  const [spotifyPlaylist, setSpotifyPlaylist] = useState(null);
  const [loadingSpotify, setLoadingSpotify] = useState(isSpotifyId);

  useEffect(() => {
    if (!isSpotifyId) return undefined;
    let cancelled = false;
    setLoadingSpotify(true);
    api
      .spotifyPlaylist(id)
      .then((res) => {
        if (!cancelled) setSpotifyPlaylist(res.playlist || null);
      })
      .catch(() => {
        if (!cancelled) setSpotifyPlaylist(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingSpotify(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, isSpotifyId]);

  const userPlaylist = !isSpotifyId ? playlists.find((p) => p.id === id) : null;
  const featuredPlaylist = !isSpotifyId ? FEATURED_PLAYLISTS.find((p) => p.id === id) : null;
  const playlist = isSpotifyId ? spotifyPlaylist : userPlaylist || featuredPlaylist;

  if (loadingSpotify) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#1DB954] border-t-transparent" />
      </div>
    );
  }

  if (!playlist) {
    return (
      <div className="rounded-xl bg-[#181818] p-8 text-center">
        <h1 className="text-xl font-bold text-white">Playlist not found</h1>
        <Button className="mt-4" onClick={() => navigate('/')}>
          Go Home
        </Button>
      </div>
    );
  }

  const title = playlist.name || playlist.title;
  const description = playlist.description || playlist.subtitle;
  const tracks = isSpotifyId
    ? playlist.tracks || []
    : playlist.trackIds
        .map((tid) => TRACKS.find((t) => t.id === tid))
        .filter(Boolean)
        .map(resolveTrackAudio);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/playlist/${playlist.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {}
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <PageTransition className="space-y-6 pb-8">
      {(actionState.success || actionState.error) && (
        <div
          className={`rounded-lg px-4 py-2.5 text-xs font-medium ${
            actionState.error
              ? 'border border-rose-500/30 bg-rose-500/10 text-rose-300'
              : 'border border-[#1DB954]/30 bg-[#1DB954]/10 text-[#1DB954]'
          }`}
        >
          {actionState.error || actionState.success}
        </div>
      )}

      <div className="flex flex-col gap-6 rounded-2xl bg-gradient-to-b from-[#242424] via-[#181818] to-[#121212] p-5 sm:flex-row sm:items-end sm:p-6">
        <Artwork
          imageUrl={playlist.imageUrl}
          gradient={playlist.gradient}
          title={title}
          size="lg"
          className="mx-auto sm:mx-0"
        />
        <div className="flex-1 space-y-2 text-center sm:text-left">
          <div className="flex items-center justify-center gap-2 sm:justify-start">
            <p className="text-xs font-bold uppercase tracking-wider text-white">Playlist</p>
            {userPlaylist && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-zinc-200">
                {userPlaylist.isPublic !== false ? (
                  <>
                    <Globe className="h-3 w-3 text-[#1DB954]" />
                    <span>Public</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-3 w-3 text-amber-400" />
                    <span>Private</span>
                  </>
                )}
              </span>
            )}
          </div>
          <h1 className="text-3xl font-extrabold text-white sm:text-5xl">{title}</h1>
          <p className="text-sm text-[#B3B3B3]">{description}</p>
          <p className="text-xs text-[#B3B3B3]">
            Created by{' '}
            <span className="font-semibold text-white">
              {userPlaylist ? user?.name || 'Alex Rivera' : 'MUSICLY Editorial'}
            </span>{' '}
            • {tracks.length} {tracks.length === 1 ? 'song' : 'songs'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-2 sm:justify-start">
            {!isSpotifyId && tracks.length > 0 && (
              <>
                <Button size="sm" onClick={() => playCollection(tracks, 0)}>
                  <Play className="h-4 w-4 fill-current" />
                  <span>Play</span>
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => playCollection([...tracks].sort(() => Math.random() - 0.5), 0)}
                >
                  <Shuffle className="h-4 w-4" />
                  <span>Shuffle</span>
                </Button>
              </>
            )}

            <Button size="sm" variant="secondary" onClick={handleShare}>
              {copiedLink ? <Check className="h-4 w-4 text-[#1DB954]" /> : <Share2 className="h-4 w-4" />}
              <span>{copiedLink ? 'Copied Link' : 'Share'}</span>
            </Button>

            {userPlaylist && (
              <>
                <Button size="sm" variant="secondary" onClick={() => setEditOpen(true)}>
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const copy = duplicatePlaylist(userPlaylist.id);
                    if (copy) navigate(`/playlist/${copy.id}`);
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Duplicate</span>
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirmDeleteOpen(true)}
                >
                  <Trash2 className="h-4 w-4 text-rose-400" />
                  <span>Delete</span>
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {tracks.length === 0 ? (
        <div className="space-y-4 rounded-xl bg-[#181818] p-6">
          <p className="text-sm text-[#B3B3B3]">
            This playlist is empty. Quick-add some tracks below:
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {TRACKS.slice(0, 6).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => addTrackToPlaylist(playlist.id, t.id)}
                className="flex items-center justify-between rounded-lg bg-[#242424] px-3 py-2 text-left text-xs text-white hover:bg-white/15 cursor-pointer"
              >
                <span>
                  {t.title} — <span className="text-[#B3B3B3]">{t.artist}</span>
                </span>
                <span className="font-semibold text-[#1DB954]">+ Add</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-1 rounded-xl bg-[#181818] p-2 sm:p-3">
          {tracks.map((track, idx) => (
            <div key={track.id} className="flex items-center gap-1">
              {userPlaylist && (
                <div className="hidden flex-col sm:flex">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => reorderPlaylistTrack(userPlaylist.id, idx, idx - 1)}
                    aria-label="Move track up"
                    className="p-0.5 text-[#B3B3B3] hover:text-white disabled:opacity-25 cursor-pointer"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === tracks.length - 1}
                    onClick={() => reorderPlaylistTrack(userPlaylist.id, idx, idx + 1)}
                    aria-label="Move track down"
                    className="p-0.5 text-[#B3B3B3] hover:text-white disabled:opacity-25 cursor-pointer"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>
              )}
              <div className="min-w-0 flex-1">
                <TrackRow
                  track={track}
                  index={idx}
                  collection={tracks}
                  onRemoveFromPlaylist={
                    userPlaylist
                      ? (tid) => removeTrackFromPlaylist(userPlaylist.id, tid)
                      : null
                  }
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {userPlaylist && (
        <>
          <EditPlaylistModal
            isOpen={editOpen}
            onClose={() => setEditOpen(false)}
            playlist={userPlaylist}
          />
          <ConfirmDialog
            isOpen={confirmDeleteOpen}
            title={`Delete "${title}"?`}
            message="This playlist will be permanently removed from your library."
            confirmLabel="Delete Playlist"
            onCancel={() => setConfirmDeleteOpen(false)}
            onConfirm={() => {
              setConfirmDeleteOpen(false);
              deletePlaylist(userPlaylist.id);
              navigate('/library');
            }}
          />
        </>
      )}
    </PageTransition>
  );
}
