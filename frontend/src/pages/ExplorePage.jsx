import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Compass, Flame, Disc3, Sparkles } from 'lucide-react';
import {
  GENRES,
  FEATURED_PLAYLISTS,
  ALBUMS,
  TRACKS,
  resolveTrackAudio,
} from '../data/mockCatalog';
import { usePlayer } from '../context/PlayerContext';
import { MediaCard } from '../components/music/MediaCard';

const POPULAR_CATEGORIES = [
  { id: 'workout', title: 'Workout & Energy', subtitle: 'High-BPM electronic & synthwave', query: 'Synthwave', color: 'from-rose-600 to-orange-900' },
  { id: 'study', title: 'Study & Coding', subtitle: 'Instrumental lo-fi & focus', query: 'Lo-Fi Beats', color: 'from-amber-600 to-yellow-900' },
  { id: 'latenight', title: 'Late Night Drive', subtitle: 'Atmospheric nightscapes', query: 'Indie Electronic', color: 'from-indigo-600 to-purple-950' },
  { id: 'chill', title: 'Chill & Unwind', subtitle: 'Smooth R&B and ambient pop', query: 'R&B / Soul', color: 'from-emerald-600 to-teal-950' },
];

export function ExplorePage() {
  const navigate = useNavigate();
  const { playCollection } = usePlayer();

  const trendingPlaylists = FEATURED_PLAYLISTS.filter((p) => p.category === 'recommended');
  const newReleases = ALBUMS.filter((a) => a.isNewRelease);

  const resolveIds = (ids) =>
    ids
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
      <div className="flex items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#1DB954]/20 via-[#181818] to-[#121212] p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1DB954]/20 text-[#1DB954]">
            <Compass className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white sm:text-3xl">Explore</h1>
            <p className="text-xs text-[#B3B3B3] sm:text-sm">
              Discover new releases, trending playlists, and genres
            </p>
          </div>
        </div>
      </div>

      {/* Popular Categories */}
      <section>
        <div className="mb-3.5 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[#1DB954]" />
          <h2 className="text-xl font-bold text-white">Popular Categories</h2>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {POPULAR_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/search?genre=${encodeURIComponent(cat.query)}`)}
              className={`rounded-xl bg-gradient-to-br ${cat.color} p-4 text-left transition-transform hover:scale-[1.02] cursor-pointer`}
            >
              <p className="text-base font-bold text-white">{cat.title}</p>
              <p className="mt-1 text-xs text-white/80">{cat.subtitle}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Trending Playlists */}
      <section>
        <div className="mb-3.5 flex items-center gap-2">
          <Flame className="h-5 w-5 text-orange-400" />
          <h2 className="text-xl font-bold text-white">Trending Playlists</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {trendingPlaylists.map((pl) => (
            <MediaCard
              key={pl.id}
              title={pl.title}
              subtitle={pl.subtitle}
              imageUrl={pl.imageUrl}
              gradient={pl.gradient}
              onClick={() => navigate(`/playlist/${pl.id}`)}
              onPlay={() => playCollection(resolveIds(pl.trackIds), 0)}
            />
          ))}
        </div>
      </section>

      {/* New Releases */}
      <section>
        <div className="mb-3.5 flex items-center gap-2">
          <Disc3 className="h-5 w-5 text-sky-400" />
          <h2 className="text-xl font-bold text-white">New Releases</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {newReleases.map((album) => (
            <MediaCard
              key={album.id}
              title={album.title}
              subtitle={`${album.type} • ${album.artist}`}
              imageUrl={album.imageUrl}
              gradient={album.gradient}
              onClick={() => navigate(`/album/${album.id}`)}
              onPlay={() => playCollection(resolveIds(album.trackIds), 0)}
            />
          ))}
        </div>
      </section>

      {/* Browse by Genre */}
      <section>
        <h2 className="mb-3.5 text-xl font-bold text-white">Browse by Genre</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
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
