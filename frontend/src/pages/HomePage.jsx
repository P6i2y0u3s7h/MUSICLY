import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play, Pause } from 'lucide-react';
import {
  TRACKS,
  ARTISTS,
  ALBUMS,
  FEATURED_PLAYLISTS,
  GENRES,
  resolveTrackAudio,
} from '../data/mockCatalog';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { api } from '../services/api';
import { Artwork } from '../components/music/Artwork';
import { MediaCard } from '../components/music/MediaCard';
import { TrackRow } from '../components/music/TrackRow';
import { HomeSkeleton } from '../components/common/Skeleton';

const HOME_FILTERS = ['All', 'Music', 'Mixes'];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function SectionHeader({ title, actionLabel, onAction }) {
  return (
    <div className="mb-3.5 flex items-center justify-between">
      <h2 className="text-xl font-bold tracking-tight text-white">{title}</h2>
      {actionLabel && (
        <button
          type="button"
          onClick={onAction}
          className="text-xs font-bold text-[#B3B3B3] hover:text-white hover:underline cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const { currentTrack, isPlaying, playTrack, playCollection, togglePlay } = usePlayer();
  const { recentlyPlayedTracks } = useLibrary();
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('All');
  const [spotifyReleases, setSpotifyReleases] = useState([]);
  const [spotifyPlaylists, setSpotifyPlaylists] = useState([]);
  const [audiusTrending, setAudiusTrending] = useState([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.spotifyNewReleases(6).catch(() => ({ albums: [] })),
      api.spotifyFeaturedPlaylists(4).catch(() => ({ playlists: [] })),
      api.audiusTrending(5).catch(() => ({ tracks: [] })),
    ]).then(([relRes, plRes, audRes]) => {
      if (cancelled) return;
      if (relRes?.albums?.length) setSpotifyReleases(relRes.albums);
      if (plRes?.playlists?.length) setSpotifyPlaylists(plRes.playlists);
      if (audRes?.tracks?.length) setAudiusTrending(audRes.tracks);
    });
    const timer = setTimeout(() => setLoading(false), 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  if (loading) {
    return <HomeSkeleton />;
  }

  const madeForYou = FEATURED_PLAYLISTS.filter((p) => p.category === 'made_for_you');
  const recommendedPlaylists = FEATURED_PLAYLISTS.filter((p) => p.category === 'recommended');
  const trendingSongs = TRACKS.filter((t) => t.isTrending).map(resolveTrackAudio);
  const newReleases = ALBUMS.filter((a) => a.isNewRelease);

  const resolvePlaylistTracks = (trackIds) =>
    trackIds
      .map((id) => TRACKS.find((t) => t.id === id))
      .filter(Boolean)
      .map(resolveTrackAudio);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="space-y-8 pb-6"
    >
      {/* Sticky Top Filter Chips + 4x2 Quick Grid */}
      <section className="-mx-3 -mt-4 bg-gradient-to-b from-[#4c1d24]/60 via-[#121212]/80 to-[#121212] px-3 pb-2 sm:-mx-6 sm:px-6">
        <div className="sticky top-0 z-10 -mx-3 mb-4 flex flex-wrap items-center justify-between gap-3 bg-[#36161b]/95 px-3 py-3 backdrop-blur-md sm:-mx-6 sm:px-6">
          <div className="flex items-center gap-2">
            {HOME_FILTERS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setActiveFilter(chip)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeFilter === chip
                    ? 'bg-white text-black'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>
          <span className="text-xs font-medium text-[#B3B3B3]">{getGreeting()}</span>
        </div>

        {/* 4x2 Compact Horizontal Quick-Access Cards */}
        <div className="grid grid-cols-2 gap-2 sm:gap-2.5 lg:grid-cols-4">
          {recentlyPlayedTracks.slice(0, 8).map((track) => {
            const active = currentTrack?.id === track.id;
            return (
              <div
                key={track.id}
                onClick={() => (active ? togglePlay() : playTrack(track, recentlyPlayedTracks))}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    active ? togglePlay() : playTrack(track, recentlyPlayedTracks);
                  }
                }}
                className="group flex h-12 cursor-pointer items-center justify-between overflow-hidden rounded-md bg-white/10 pr-2 transition-colors hover:bg-white/20 sm:h-14 sm:pr-2.5"
              >
                <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
                  <Artwork
                    imageUrl={track.imageUrl}
                    gradient={track.gradient}
                    title={track.title}
                    size="sm"
                    className="h-12 w-12 rounded-none sm:h-14 sm:w-14"
                  />
                  <span
                    className={`line-clamp-2 text-[11px] font-bold leading-tight sm:text-xs ${
                      active ? 'text-[#1DB954]' : 'text-white'
                    }`}
                  >
                    {track.title}
                  </span>
                </div>
                <span
                  className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1DB954] text-black shadow-lg transition-all sm:flex ${
                    active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                  }`}
                >
                  {active && isPlaying ? (
                    <Pause className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Popular on Spotify (Live Spotify New Releases & Featured Playlists when configured) */}
      {spotifyReleases.length > 0 && (activeFilter === 'All' || activeFilter === 'Music') && (
        <section>
          <SectionHeader
            title="New Album Releases on Spotify"
            actionLabel="Explore"
            onAction={() => navigate('/explore')}
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {spotifyReleases.map((album) => (
              <MediaCard
                key={album.id}
                title={album.title}
                subtitle={`${album.year} • ${album.artist}`}
                imageUrl={album.imageUrl}
                provider="spotify"
                onClick={() => navigate(`/album/${album.id}`)}
              />
            ))}
          </div>
        </section>
      )}

      {spotifyPlaylists.length > 0 && (activeFilter === 'All' || activeFilter === 'Mixes') && (
        <section>
          <SectionHeader
            title="Popular on Spotify"
            actionLabel="Show all"
            onAction={() => navigate('/explore')}
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {spotifyPlaylists.map((pl) => (
              <MediaCard
                key={pl.id}
                title={pl.title}
                subtitle={pl.subtitle}
                imageUrl={pl.imageUrl}
                provider="spotify"
                onClick={() => navigate(`/playlist/${pl.id}`)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Trending on Audius (Full-Track Playable Streams) */}
      {audiusTrending.length > 0 && (activeFilter === 'All' || activeFilter === 'Music') && (
        <section>
          <SectionHeader
            title="Trending on Audius"
            actionLabel="Search"
            onAction={() => navigate('/search')}
          />
          <div className="rounded-xl bg-[#181818] p-2 sm:p-3">
            {audiusTrending.map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                index={idx}
                collection={audiusTrending}
              />
            ))}
          </div>
        </section>
      )}

      {/* Made For You / Your Top Mixes */}
      {(activeFilter === 'All' || activeFilter === 'Mixes') && (
        <section>
          <SectionHeader
            title="Your top mixes"
            actionLabel="Show all"
            onAction={() => navigate('/library')}
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {madeForYou.map((pl) => {
              const tracks = resolvePlaylistTracks(pl.trackIds);
              return (
                <MediaCard
                  key={pl.id}
                  title={pl.title}
                  subtitle={pl.subtitle}
                  imageUrl={pl.imageUrl}
                  gradient={pl.gradient}
                  badge={pl.badge}
                  badgeColor={pl.badgeColor}
                  onClick={() => navigate(`/playlist/${pl.id}`)}
                  onPlay={() => playCollection(tracks, 0)}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* Trending Songs */}
      {(activeFilter === 'All' || activeFilter === 'Music') && (
        <section>
          <SectionHeader
            title="Trending Songs"
            actionLabel="Show all"
            onAction={() => navigate('/search')}
          />
          <div className="rounded-xl bg-[#181818] p-2 sm:p-3">
            {trendingSongs.map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                index={idx}
                collection={trendingSongs}
              />
            ))}
          </div>
        </section>
      )}

      {/* Popular Artists */}
      {(activeFilter === 'All' || activeFilter === 'Music') && (
        <section>
          <SectionHeader title="Popular Artists" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {ARTISTS.map((artist) => {
              const artistTracks = TRACKS.filter((t) => t.artistId === artist.id).map(resolveTrackAudio);
              return (
                <MediaCard
                  key={artist.id}
                  title={artist.name}
                  subtitle="Artist"
                  imageUrl={artist.imageUrl}
                  gradient={artist.gradient}
                  variant="circle"
                  onClick={() => navigate(`/artist/${artist.id}`)}
                  onPlay={() => playCollection(artistTracks, 0)}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* Featured Albums */}
      {(activeFilter === 'All' || activeFilter === 'Music') && (
        <section>
          <SectionHeader title="Featured Albums" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {ALBUMS.map((album) => {
              const albumTracks = resolvePlaylistTracks(album.trackIds);
              return (
                <MediaCard
                  key={album.id}
                  title={album.title}
                  subtitle={`${album.year} • ${album.artist}`}
                  imageUrl={album.imageUrl}
                  gradient={album.gradient}
                  onClick={() => navigate(`/album/${album.id}`)}
                  onPlay={() => playCollection(albumTracks, 0)}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* New Releases */}
      {(activeFilter === 'All' || activeFilter === 'Music') && (
        <section>
          <SectionHeader title="New Releases" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {newReleases.map((album) => {
              const albumTracks = resolvePlaylistTracks(album.trackIds);
              return (
                <MediaCard
                  key={album.id}
                  title={album.title}
                  subtitle={`${album.type} • ${album.artist}`}
                  imageUrl={album.imageUrl}
                  gradient={album.gradient}
                  onClick={() => navigate(`/album/${album.id}`)}
                  onPlay={() => playCollection(albumTracks, 0)}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* Recommended Playlists */}
      {(activeFilter === 'All' || activeFilter === 'Mixes') && (
        <section>
          <SectionHeader title="Recommended Playlists" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {recommendedPlaylists.map((pl) => {
              const tracks = resolvePlaylistTracks(pl.trackIds);
              return (
                <MediaCard
                  key={pl.id}
                  title={pl.title}
                  subtitle={pl.subtitle}
                  imageUrl={pl.imageUrl}
                  gradient={pl.gradient}
                  onClick={() => navigate(`/playlist/${pl.id}`)}
                  onPlay={() => playCollection(tracks, 0)}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* Popular Genres */}
      <section>
        <SectionHeader title="Popular Genres" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {GENRES.map((genre) => (
            <button
              key={genre.id}
              type="button"
              onClick={() => navigate(`/search?genre=${encodeURIComponent(genre.name)}`)}
              className={`group relative h-24 overflow-hidden rounded-xl bg-gradient-to-br ${genre.color} p-4 text-left shadow-md transition-transform hover:scale-[1.02] cursor-pointer`}
            >
              <span className="text-base font-bold text-white">{genre.name}</span>
              <span className="pointer-events-none absolute -right-3 -bottom-3 h-16 w-16 rotate-12 rounded-lg bg-white/15 transition-transform group-hover:rotate-6" />
            </button>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
