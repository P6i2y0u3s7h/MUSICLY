import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Library as LibraryIcon } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { ARTISTS, ALBUMS, TRACKS, resolveTrackAudio } from '../data/mockCatalog';
import { MediaCard } from '../components/music/MediaCard';
import { PageTransition } from '../components/common/PageTransition';

const FILTERS = ['All', 'Playlists', 'Artists', 'Albums'];

export function LibraryPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('All');
  const [sortBy, setSortBy] = useState('recent'); // 'recent' | 'alpha'
  const {
    playlists,
    likedTracks,
    recentlyPlayedTracks,
    savedAlbumIds,
    followedArtistIds,
  } = useLibrary();
  const { playCollection } = usePlayer();

  const resolveIds = (ids) =>
    ids
      .map((id) => TRACKS.find((t) => t.id === id))
      .filter(Boolean)
      .map(resolveTrackAudio);

  const sortedPlaylists =
    sortBy === 'alpha'
      ? [...playlists].sort((a, b) => a.name.localeCompare(b.name))
      : playlists;

  const followedArtists = ARTISTS.filter((a) => followedArtistIds.includes(a.id));
  const sortedArtists =
    sortBy === 'alpha'
      ? [...followedArtists].sort((a, b) => a.name.localeCompare(b.name))
      : followedArtists;

  const savedAlbums = ALBUMS.filter((a) => savedAlbumIds.includes(a.id));
  const sortedAlbums =
    sortBy === 'alpha'
      ? [...savedAlbums].sort((a, b) => a.title.localeCompare(b.title))
      : savedAlbums;

  return (
    <PageTransition className="space-y-6 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <LibraryIcon className="h-6 w-6 text-[#1DB954]" />
          <h1 className="text-2xl font-bold text-white">Your Library</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                filter === item
                  ? 'bg-white text-black'
                  : 'bg-[#242424] text-white hover:bg-white/20'
              }`}
            >
              {item}
            </button>
          ))}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort library"
            className="rounded-full border border-white/10 bg-[#242424] px-3 py-1.5 text-xs font-semibold text-white focus:border-[#1DB954] focus:outline-none"
          >
            <option value="recent">Recently Added</option>
            <option value="alpha">Alphabetical (A–Z)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {(filter === 'All' || filter === 'Playlists') && (
          <>
            <MediaCard
              title="Liked Songs"
              subtitle={`${likedTracks.length} liked songs`}
              variant="liked"
              onClick={() => navigate('/liked')}
              onPlay={() => playCollection(likedTracks, 0)}
            />
            <MediaCard
              title="Recently Played"
              subtitle={`${recentlyPlayedTracks.length} tracks`}
              variant="recent"
              onClick={() => navigate('/recent')}
              onPlay={() => playCollection(recentlyPlayedTracks, 0)}
            />
            {sortedPlaylists.map((pl) => {
              const tracks = resolveIds(pl.trackIds);
              return (
                <MediaCard
                  key={pl.id}
                  title={pl.name}
                  subtitle={`${pl.trackIds.length} songs`}
                  imageUrl={pl.imageUrl}
                  gradient={pl.gradient}
                  onClick={() => navigate(`/playlist/${pl.id}`)}
                  onPlay={() => playCollection(tracks, 0)}
                />
              );
            })}
          </>
        )}

        {(filter === 'All' || filter === 'Artists') &&
          sortedArtists.map((artist) => {
            const tracks = TRACKS.filter((t) => t.artistId === artist.id).map(resolveTrackAudio);
            return (
              <MediaCard
                key={artist.id}
                title={artist.name}
                subtitle="Artist"
                imageUrl={artist.imageUrl}
                gradient={artist.gradient}
                variant="circle"
                onClick={() => navigate(`/artist/${artist.id}`)}
                onPlay={() => playCollection(tracks, 0)}
              />
            );
          })}

        {(filter === 'All' || filter === 'Albums') &&
          sortedAlbums.map((album) => {
            const tracks = resolveIds(album.trackIds);
            return (
              <MediaCard
                key={album.id}
                title={album.title}
                subtitle={`${album.year} • ${album.artist}`}
                imageUrl={album.imageUrl}
                gradient={album.gradient}
                onClick={() => navigate(`/album/${album.id}`)}
                onPlay={() => playCollection(tracks, 0)}
              />
            );
          })}
      </div>
    </PageTransition>
  );
}
