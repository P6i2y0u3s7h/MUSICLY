import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search as SearchIcon, X, Clock, Trash2 } from 'lucide-react';
import { ARTISTS, GENRES, TRACKS, resolveTrackAudio } from '../data/mockCatalog';
import { useDebounce } from '../hooks/useDebounce';
import { searchCatalog } from '../services/musicService';
import { api } from '../services/api';
import { usePlayer } from '../context/PlayerContext';
import { TrackRow } from '../components/music/TrackRow';
import { MediaCard } from '../components/music/MediaCard';
import { SkeletonRow } from '../components/common/Skeleton';

const HISTORY_KEY = 'pulse_search_history';

function readHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function SearchPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialGenre = searchParams.get('genre') || '';

  const [query, setQuery] = useState(initialQuery);
  const [genreFilter, setGenreFilter] = useState(initialGenre);
  const [artistFilter, setArtistFilter] = useState('');
  const [sortBy, setSortBy] = useState('popularity');
  const [history, setHistory] = useState(readHistory);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState({
    songs: [],
    artists: [],
    albums: [],
    playlists: [],
    genres: [],
  });

  const debouncedQuery = useDebounce(query, 250);
  const { playCollection } = usePlayer();

  useEffect(() => {
    const qParam = searchParams.get('q') || '';
    const gParam = searchParams.get('genre') || '';
    if (qParam) setQuery(qParam);
    if (gParam) setGenreFilter(gParam);
  }, [searchParams]);

  const addToHistory = useCallback((term) => {
    const clean = term.trim();
    if (!clean) return;
    setHistory((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearHistory = () => {
    localStorage.removeItem(HISTORY_KEY);
    setHistory([]);
  };

  const hasActiveSearch = Boolean(debouncedQuery.trim() || genreFilter || artistFilter);

  useEffect(() => {
    let cancelled = false;
    if (!hasActiveSearch) {
      setResults({ songs: [], artists: [], albums: [], playlists: [], genres: [] });
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    Promise.all([
      searchCatalog({
        q: debouncedQuery,
        genre: genreFilter,
        artist: artistFilter,
        sort: sortBy,
      }),
      debouncedQuery.trim()
        ? api.spotifySearch(debouncedQuery.trim()).catch(() => null)
        : Promise.resolve(null),
    ])
      .then(([localRes, extRes]) => {
        if (cancelled) return;
        const spotifyTracks = extRes?.spotify?.tracks || [];
        const audiusTracks = extRes?.audius?.tracks || [];
        const spotifyArtists = extRes?.spotify?.artists || [];
        const spotifyAlbums = extRes?.spotify?.albums || [];
        const spotifyPlaylists = extRes?.spotify?.playlists || [];

        const dedupeByKey = (items, getKey) => {
          const seen = new Set();
          return items.filter((item) => {
            const k = getKey(item);
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
          });
        };

        setResults({
          songs: dedupeByKey(
            [...audiusTracks, ...spotifyTracks, ...localRes.songs],
            (t) => `${t.provider || 'pulse'}:${t.title.toLowerCase()}:${t.artist.toLowerCase()}`
          ),
          artists: dedupeByKey(
            [...spotifyArtists, ...localRes.artists],
            (a) => `${a.provider || 'pulse'}:${a.name.toLowerCase()}`
          ),
          albums: dedupeByKey(
            [...spotifyAlbums, ...localRes.albums],
            (al) => `${al.provider || 'pulse'}:${al.title.toLowerCase()}`
          ),
          playlists: dedupeByKey(
            [...spotifyPlaylists, ...localRes.playlists],
            (p) => `${p.provider || 'pulse'}:${p.title.toLowerCase()}`
          ),
          genres: localRes.genres,
        });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, genreFilter, artistFilter, sortBy, hasActiveSearch]);

  const totalMatches =
    results.songs.length +
    results.artists.length +
    results.albums.length +
    results.playlists.length +
    results.genres.length;

  return (
    <div className="space-y-6 pb-8">
      {/* Search Bar + Filters */}
      <div className="space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addToHistory(query);
          }}
          className="relative max-w-xl"
        >
          <SearchIcon className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#B3B3B3]" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!e.target.value && !genreFilter) setSearchParams({});
            }}
            placeholder="Search songs, artists, albums, playlists, or genres..."
            className="w-full rounded-full border border-white/10 bg-[#242424] py-3 pr-10 pl-11 text-sm text-white placeholder-[#B3B3B3] focus:border-[#1DB954] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                if (!genreFilter) setSearchParams({});
              }}
              aria-label="Clear search"
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-[#B3B3B3] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </form>

        {/* Filter by Genre, Filter by Artist, Sort by Popularity */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={genreFilter}
            onChange={(e) => setGenreFilter(e.target.value)}
            aria-label="Filter by genre"
            className="rounded-full border border-white/10 bg-[#242424] px-3.5 py-1.5 text-xs font-medium text-white focus:border-[#1DB954] focus:outline-none"
          >
            <option value="">All Genres</option>
            {GENRES.map((g) => (
              <option key={g.id} value={g.name}>
                {g.name}
              </option>
            ))}
          </select>

          <select
            value={artistFilter}
            onChange={(e) => setArtistFilter(e.target.value)}
            aria-label="Filter by artist"
            className="rounded-full border border-white/10 bg-[#242424] px-3.5 py-1.5 text-xs font-medium text-white focus:border-[#1DB954] focus:outline-none"
          >
            <option value="">All Artists</option>
            {ARTISTS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort results"
            className="rounded-full border border-white/10 bg-[#242424] px-3.5 py-1.5 text-xs font-medium text-white focus:border-[#1DB954] focus:outline-none"
          >
            <option value="popularity">Sort: Popularity</option>
            <option value="title">Sort: Title (A–Z)</option>
          </select>

          {(genreFilter || artistFilter || query) && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setGenreFilter('');
                setArtistFilter('');
                setSearchParams({});
              }}
              className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/20 hover:text-white cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Empty Query View: Search History + Browse All Genres */}
      {!hasActiveSearch ? (
        <div className="space-y-8">
          {history.length > 0 && (
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold text-white">
                  <Clock className="h-4 w-4 text-[#B3B3B3]" />
                  <span>Recent Searches</span>
                </h2>
                <button
                  type="button"
                  onClick={clearHistory}
                  className="flex items-center gap-1 text-xs font-semibold text-[#B3B3B3] hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear search history</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {history.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="rounded-full bg-[#242424] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-white/20 cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </section>
          )}

          <section>
            <h1 className="mb-4 text-xl font-bold text-white">Browse all genres</h1>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {GENRES.map((genre) => (
                <button
                  key={genre.id}
                  type="button"
                  onClick={() => setGenreFilter(genre.name)}
                  className={`group relative h-24 overflow-hidden rounded-xl bg-gradient-to-br ${genre.color} p-4 text-left shadow-lg transition-transform hover:scale-[1.02] cursor-pointer`}
                >
                  <span className="text-base font-bold text-white">{genre.name}</span>
                  <span className="pointer-events-none absolute -right-3 -bottom-3 h-16 w-16 rotate-12 rounded-xl bg-white/15" />
                </button>
              ))}
            </div>
          </section>
        </div>
      ) : loading ? (
        <div className="space-y-2 rounded-xl bg-[#181818] p-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonRow key={i} />
          ))}
        </div>
      ) : totalMatches === 0 ? (
        <div className="rounded-xl bg-[#181818] p-8 text-center">
          <p className="text-base font-semibold text-white">
            No results found
          </p>
          <p className="mt-1 text-sm text-[#B3B3B3]">
            Try adjusting your search query, genre filter, or artist filter.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {results.songs.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-bold text-white">Songs</h2>
              <div className="rounded-xl bg-[#181818] p-2 sm:p-3">
                {results.songs.map((track, idx) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    index={idx}
                    collection={results.songs}
                  />
                ))}
              </div>
            </section>
          )}

          {results.artists.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-bold text-white">Artists</h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {results.artists.map((artist) => {
                  const tracks = TRACKS.filter((t) => t.artistId === artist.id).map(resolveTrackAudio);
                  return (
                    <MediaCard
                      key={artist.id}
                      title={artist.name}
                      subtitle={artist.genre}
                      imageUrl={artist.imageUrl}
                      gradient={artist.gradient}
                      provider={artist.provider}
                      variant="circle"
                      onClick={() => {
                        addToHistory(artist.name);
                        navigate(`/artist/${artist.id}`);
                      }}
                      onPlay={artist.provider === 'spotify' ? undefined : () => playCollection(tracks, 0)}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {results.albums.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-bold text-white">Albums</h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {results.albums.map((album) => {
                  const tracks = (album.trackIds || [])
                    .map((id) => TRACKS.find((t) => t.id === id))
                    .filter(Boolean)
                    .map(resolveTrackAudio);
                  return (
                    <MediaCard
                      key={album.id}
                      title={album.title}
                      subtitle={`${album.year || ''} • ${album.artist}`}
                      imageUrl={album.imageUrl}
                      gradient={album.gradient}
                      provider={album.provider}
                      onClick={() => {
                        addToHistory(album.title);
                        navigate(`/album/${album.id}`);
                      }}
                      onPlay={album.provider === 'spotify' ? undefined : () => playCollection(tracks, 0)}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {results.playlists.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-bold text-white">Playlists</h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {results.playlists.map((pl) => {
                  const tracks = (pl.trackIds || [])
                    .map((id) => TRACKS.find((t) => t.id === id))
                    .filter(Boolean)
                    .map(resolveTrackAudio);
                  return (
                    <MediaCard
                      key={pl.id}
                      title={pl.title}
                      subtitle={pl.subtitle}
                      imageUrl={pl.imageUrl}
                      gradient={pl.gradient}
                      provider={pl.provider}
                      onClick={() => {
                        addToHistory(pl.title);
                        navigate(`/playlist/${pl.id}`);
                      }}
                      onPlay={pl.provider === 'spotify' ? undefined : () => playCollection(tracks, 0)}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {results.genres.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-bold text-white">Genres</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {results.genres.map((genre) => (
                  <button
                    key={genre.id}
                    type="button"
                    onClick={() => setGenreFilter(genre.name)}
                    className={`h-20 rounded-xl bg-gradient-to-br ${genre.color} p-4 text-left font-bold text-white transition-transform hover:scale-[1.02] cursor-pointer`}
                  >
                    {genre.name}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
