import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Play, Shuffle, Heart, ExternalLink } from 'lucide-react';
import { ALBUMS, TRACKS, resolveTrackAudio } from '../data/mockCatalog';
import { api } from '../services/api';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { Artwork } from '../components/music/Artwork';
import { TrackRow } from '../components/music/TrackRow';
import { ProviderBadge } from '../components/music/ProviderBadge';
import { Button } from '../components/common/Button';
import { PageTransition } from '../components/common/PageTransition';

export function AlbumDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { playCollection } = usePlayer();
  const { isAlbumSaved, toggleSaveAlbum } = useLibrary();

  const isSpotifyId = id?.startsWith('sp-album-');
  const [spotifyAlbum, setSpotifyAlbum] = useState(null);
  const [loading, setLoading] = useState(isSpotifyId);

  useEffect(() => {
    if (!isSpotifyId) return undefined;
    let cancelled = false;
    setLoading(true);
    api
      .spotifyAlbum(id)
      .then((res) => {
        if (!cancelled) setSpotifyAlbum(res.album || null);
      })
      .catch(() => {
        if (!cancelled) setSpotifyAlbum(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, isSpotifyId]);

  const localAlbum = !isSpotifyId ? ALBUMS.find((a) => a.id === id) : null;
  const album = isSpotifyId ? spotifyAlbum : localAlbum;

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#1DB954] border-t-transparent" />
      </div>
    );
  }

  if (!album) {
    return (
      <div className="rounded-xl bg-[#181818] p-8 text-center">
        <h1 className="text-xl font-bold text-white">Album not found</h1>
        <Button className="mt-4" onClick={() => navigate('/')}>
          Go Home
        </Button>
      </div>
    );
  }

  const tracks = isSpotifyId
    ? album.tracks || []
    : album.trackIds
        .map((tid) => TRACKS.find((t) => t.id === tid))
        .filter(Boolean)
        .map(resolveTrackAudio);

  const saved = isAlbumSaved(album.id);

  const handleShufflePlay = () => {
    if (tracks.length === 0) return;
    const shuffled = [...tracks].sort(() => Math.random() - 0.5);
    playCollection(shuffled, 0);
  };

  return (
    <PageTransition className="space-y-6 pb-6">
      <div className="flex flex-col gap-5 rounded-2xl bg-gradient-to-b from-[#242424] via-[#181818] to-[#121212] p-5 sm:flex-row sm:items-end sm:p-6">
        <Artwork
          imageUrl={album.imageUrl}
          gradient={album.gradient}
          title={album.title}
          size="lg"
          className="mx-auto sm:mx-0"
        />
        <div className="flex-1 space-y-2 text-center sm:text-left">
          <div className="flex items-center justify-center gap-2 sm:justify-start">
            <p className="text-xs font-bold uppercase tracking-wider text-white">{album.type}</p>
            <ProviderBadge provider={album.provider} />
          </div>
          <h1 className="text-3xl font-extrabold text-white sm:text-5xl">{album.title}</h1>
          <p className="text-sm text-[#B3B3B3]">
            {album.artistId ? (
              <Link to={`/artist/${album.artistId}`} className="font-semibold text-white hover:underline">
                {album.artist}
              </Link>
            ) : (
              <span className="font-semibold text-white">{album.artist}</span>
            )}{' '}
            • {album.releaseDate || album.year} • {tracks.length} {tracks.length === 1 ? 'song' : 'songs'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2 sm:justify-start">
            {!isSpotifyId && tracks.length > 0 && (
              <>
                <Button onClick={() => playCollection(tracks, 0)}>
                  <Play className="h-4 w-4 fill-current" />
                  <span>Play</span>
                </Button>
                <Button variant="secondary" onClick={handleShufflePlay}>
                  <Shuffle className="h-4 w-4" />
                  <span>Shuffle</span>
                </Button>
              </>
            )}
            <Button variant="ghost" onClick={() => toggleSaveAlbum(album.id)}>
              <Heart className={`h-4 w-4 ${saved ? 'fill-[#1DB954] text-[#1DB954]' : ''}`} />
              <span>{saved ? 'Saved' : 'Save Album'}</span>
            </Button>
            {album.externalUrl && (
              <a
                href={album.externalUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
              >
                <span>Open in Spotify</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-[#181818] p-2 sm:p-3">
        {tracks.map((track, idx) => (
          <TrackRow key={track.id} track={track} index={idx} collection={tracks} />
        ))}
      </div>
    </PageTransition>
  );
}
