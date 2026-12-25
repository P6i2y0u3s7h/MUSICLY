import { useState, useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import { Library, Plus, X, Search, ListFilter, Pin, Maximize2 } from 'lucide-react';
import { useLibrary } from '../../context/LibraryContext';
import { ARTISTS } from '../../data/mockCatalog';
import { Artwork } from '../music/Artwork';

const LIB_FILTERS = ['All', 'Playlists', 'Artists'];

export function Sidebar({ isOpen, onClose, onCreatePlaylist }) {
  const { likedTrackIds, recentlyPlayedIds, playlists } = useLibrary();
  const [filter, setFilter] = useState('All');
  const [searchOpen, setSearchOpen] = useState(false);
  const [libQuery, setLibQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('Recents'); // 'Recents' | 'A-Z'
  const [expanded, setExpanded] = useState(false);

  const rowClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg p-2 transition-colors ${
      isActive ? 'bg-[#242424]' : 'hover:bg-[#1F1F1F]'
    }`;

  const q = libQuery.trim().toLowerCase();

  const filteredPlaylists = useMemo(() => {
    const list = playlists.filter((pl) => pl.name.toLowerCase().includes(q));
    if (sortOrder === 'A-Z') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [playlists, q, sortOrder]);

  const filteredArtists = useMemo(() => {
    const list = ARTISTS.filter((a) => a.name.toLowerCase().includes(q));
    if (sortOrder === 'A-Z') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [q, sortOrder]);

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/70 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col rounded-none bg-[#121212] transition-all duration-200 lg:static lg:translate-x-0 lg:rounded-lg ${
          expanded ? 'w-80 lg:w-88' : 'w-72 lg:w-72'
        } ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Library Header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <NavLink
            to="/library"
            onClick={onClose}
            className="flex items-center gap-2.5 text-[#B3B3B3] transition-colors hover:text-white"
          >
            <Library className="h-5 w-5" />
            <span className="text-sm font-bold">Your Library</span>
          </NavLink>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onCreatePlaylist();
                onClose();
              }}
              aria-label="Create playlist"
              className="flex items-center gap-1 rounded-full bg-[#1F1F1F] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#2A2A2A] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create</span>
            </button>
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              aria-label={expanded ? 'Collapse library' : 'Expand library'}
              className="hidden rounded-full p-1.5 text-[#B3B3B3] transition-colors hover:bg-[#242424] hover:text-white lg:inline-flex cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 text-[#B3B3B3] hover:bg-[#242424] hover:text-white lg:hidden cursor-pointer"
              aria-label="Close library"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 px-4 py-2">
          {LIB_FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                filter === item
                  ? 'bg-white text-black'
                  : 'bg-[#242424] text-white hover:bg-[#2F2F2F]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {/* Search & Sort Row (Spotify style) */}
        <div className="flex items-center justify-between gap-2 px-4 py-1.5">
          {searchOpen ? (
            <div className="flex flex-1 items-center gap-1.5 rounded-md bg-[#242424] px-2 py-1">
              <Search className="h-3.5 w-3.5 shrink-0 text-[#B3B3B3]" />
              <input
                type="text"
                autoFocus
                value={libQuery}
                onChange={(e) => setLibQuery(e.target.value)}
                placeholder="Search in Your Library"
                className="w-full bg-transparent text-xs text-white placeholder-[#B3B3B3] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setLibQuery('');
                  setSearchOpen(false);
                }}
                aria-label="Close library search"
                className="text-[#B3B3B3] hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search in Your Library"
              className="rounded-full p-1.5 text-[#B3B3B3] transition-colors hover:bg-[#242424] hover:text-white cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setSortOrder((s) => (s === 'Recents' ? 'A-Z' : 'Recents'))}
            className="flex items-center gap-1.5 text-xs font-medium text-[#B3B3B3] transition-colors hover:text-white cursor-pointer"
          >
            <span>{sortOrder}</span>
            <ListFilter className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Scrollable Library Items */}
        <div className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
          {(filter === 'All' || filter === 'Playlists') && (
            <>
              {(!q || 'liked songs'.includes(q)) && (
                <NavLink to="/liked" onClick={onClose} className={rowClass}>
                  <Artwork variant="liked" size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">Liked Songs</p>
                    <p className="flex items-center gap-1 truncate text-xs text-[#B3B3B3]">
                      <Pin className="h-3 w-3 shrink-0 fill-[#1DB954] text-[#1DB954]" />
                      <span>Playlist • {likedTrackIds.length} songs</span>
                    </p>
                  </div>
                </NavLink>
              )}

              {(!q || 'recently played'.includes(q)) && (
                <NavLink to="/recent" onClick={onClose} className={rowClass}>
                  <Artwork variant="recent" size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">Recently Played</p>
                    <p className="truncate text-xs text-[#B3B3B3]">
                      History • {recentlyPlayedIds.length} tracks
                    </p>
                  </div>
                </NavLink>
              )}

              {filteredPlaylists.map((pl) => (
                <NavLink
                  key={pl.id}
                  to={`/playlist/${pl.id}`}
                  onClick={onClose}
                  className={rowClass}
                >
                  <Artwork gradient={pl.gradient} title={pl.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">{pl.name}</p>
                    <p className="truncate text-xs text-[#B3B3B3]">
                      Playlist • {pl.trackIds.length} songs
                    </p>
                  </div>
                </NavLink>
              ))}
            </>
          )}

          {(filter === 'All' || filter === 'Artists') &&
            filteredArtists.map((artist) => (
              <NavLink
                key={artist.id}
                to={`/artist/${artist.id}`}
                onClick={onClose}
                className={rowClass}
              >
                <Artwork
                  imageUrl={artist.imageUrl}
                  gradient={artist.gradient}
                  title={artist.name}
                  variant="circle"
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">{artist.name}</p>
                  <p className="truncate text-xs text-[#B3B3B3]">Artist</p>
                </div>
              </NavLink>
            ))}
        </div>
      </aside>
    </>
  );
}
