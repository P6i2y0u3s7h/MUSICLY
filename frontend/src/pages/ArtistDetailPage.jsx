import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, BadgeCheck, UserPlus, UserCheck, ExternalLink } from 'lucide-react';
import { ARTISTS, TRACKS, ALBUMS, resolveTrackAudio } from '../data/mockCatalog';
import { api } from '../services/api';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { Artwork } from '../components/music/Artwork';
import { TrackRow } from '../components/music/TrackRow';
import { MediaCard } from '../components/music/MediaCard';
import { ProviderBadge } from '../components/music/ProviderBadge';
import { Button } from '../components/common/Button';
import { PageTransition } from '../components/common/PageTransition';

export function ArtistDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { playCollection } = usePlayer();
  const { isArtistFollowed, toggleFollowArtist } = useLibrary();

  const isSpotifyId = id?.startsWith('sp-artist-');
  const [spotifyArtist, setSpotifyArtist] = useState(null);
  const [loading, setLoading] = useState(isSpotifyId);

  useEffect(() => {
    if (!isSpotifyId) return undefined;
    let cancelled = false;
    setLoading(true);
    api
      .spotifyArtist(id)
      .then((res) => {
        if (!cancelled) setSpotifyArtist(res.artist || null);
      })
      .catch(() => {
        if (!cancelled) setSpotifyArtist(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, isSpotifyId]);

  const localArtist = !isSpotifyId ? ARTISTS.find((a) => a.id === id) : null;
  const artist = isSpotifyId ? spotifyArtist : localArtist;

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#1DB954] border-t-transparent" />
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="rounded-xl bg-[#181818] p-8 text-center">
        <h1 className="text-xl font-bold text-white">Artist not found</h1>
        <Button className="mt-4" onClick={() => navigate('/')}>
          Go Home
        </Button>
      </div>
    );
  }

  const artistTracks = isSpotifyId
    ? artist.topTracks || []
    : TRACKS.filter((t) => t.artistId === artist.id).map(resolveTrackAudio);
  const artistAlbums = isSpotifyId
    ? artist.albums || []
    : ALBUMS.filter((a) => a.artistId === artist.id);
  const relatedArtists = isSpotifyId
    ? artist.relatedArtists || []
    : ARTISTS.filter((a) => a.id !== artist.id).slice(0, 4);
  const followed = isArtistFollowed(artist.id);

  return (
    <PageTransition className="space-y-8 pb-6">
      <div className="flex flex-col gap-6 rounded-2xl bg-gradient-to-b from-[#242424] via-[#181818] to-[#121212] p-6 sm:flex-row sm:items-end">
        <Artwork imageUrl={artist.imageUrl} gradient={artist.gradient} title={artist.name} variant="circle" size="lg" />
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-400">
            <BadgeCheck className="h-4 w-4" />
            <span>Verified Artist</span>
            <ProviderBadge provider={artist.provider} />
          </div>
          <h1 className="text-3xl font-extrabold text-white sm:text-5xl">{artist.name}</h1>
          <p className="text-sm text-[#B3B3B3]">
            {artist.monthlyListeners
              ? `${artist.monthlyListeners} monthly listeners`
              : `${(artist.followers || 0).toLocaleString()} followers`}{' '}
            • {artist.genre}
          </p>
          {artist.bio && <p className="max-w-xl text-xs text-zinc-400">{artist.bio}</p>}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {!isSpotifyId && artistTracks.length > 0 && (
              <Button onClick={() => playCollection(artistTracks, 0)}>
                <Play className="h-4 w-4 fill-current" />
                <span>Play Popular</span>
              </Button>
            )}
            <Button variant="secondary" onClick={() => toggleFollowArtist(artist.id)}>
              {followed ? <UserCheck className="h-4 w-4 text-[#1DB954]" /> : <UserPlus className="h-4 w-4" />}
              <span>{followed ? 'Following' : 'Follow'}</span>
            </Button>
            {artist.externalUrl && (
              <a
                href={artist.externalUrl}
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

      {artistTracks.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold text-white">Popular</h2>
          <div className="rounded-xl bg-[#181818] p-2 sm:p-3">
            {artistTracks.map((track, idx) => (
              <TrackRow key={track.id} track={track} index={idx} collection={artistTracks} />
            ))}
          </div>
        </section>
      )}

      {artistAlbums.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold text-white">Discography</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {artistAlbums.map((album) => {
              const tracks = (album.trackIds || [])
                .map((tid) => TRACKS.find((t) => t.id === tid))
                .filter(Boolean)
                .map(resolveTrackAudio);
              return (
                <MediaCard
                  key={album.id}
                  title={album.title}
                  subtitle={`${album.year} • ${album.type}`}
                  imageUrl={album.imageUrl}
                  gradient={album.gradient}
                  provider={album.provider}
                  onClick={() => navigate(`/album/${album.id}`)}
                  onPlay={album.provider === 'spotify' ? undefined : () => playCollection(tracks, 0)}
                />
              );
            })}
          </div>
        </section>
      )}

      {relatedArtists.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold text-white">Related Artists</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {relatedArtists.map((rel) => {
              const relTracks = TRACKS.filter((t) => t.artistId === rel.id).map(resolveTrackAudio);
              return (
                <MediaCard
                  key={rel.id}
                  title={rel.name}
                  subtitle={rel.genre}
                  imageUrl={rel.imageUrl}
                  gradient={rel.gradient}
                  provider={rel.provider}
                  variant="circle"
                  onClick={() => navigate(`/artist/${rel.id}`)}
                  onPlay={rel.provider === 'spotify' ? undefined : () => playCollection(relTracks, 0)}
                />
              );
            })}
          </div>
        </section>
      )}
    </PageTransition>
  );
}
