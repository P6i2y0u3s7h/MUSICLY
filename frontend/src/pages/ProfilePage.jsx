import { useNavigate, Link } from 'react-router-dom';
import { User, Headphones, Heart, ListMusic, Disc3, Settings } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { TRACKS, resolveTrackAudio } from '../data/mockCatalog';
import { MediaCard } from '../components/music/MediaCard';
import { Button } from '../components/common/Button';

export function ProfilePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { playlists, likedTrackIds, recentlyPlayedIds, followedArtistIds } = useLibrary();
  const { playCollection } = usePlayer();

  const resolveIds = (ids) =>
    ids
      .map((id) => TRACKS.find((t) => t.id === id))
      .filter(Boolean)
      .map(resolveTrackAudio);

  const stats = [
    { label: 'Tracks Played', value: recentlyPlayedIds.length, icon: Headphones, color: 'text-[#1DB954]' },
    { label: 'Liked Songs', value: likedTrackIds.length, icon: Heart, color: 'text-rose-400' },
    { label: 'Public Playlists', value: playlists.length, icon: ListMusic, color: 'text-sky-400' },
    { label: 'Artists Followed', value: followedArtistIds.length, icon: Disc3, color: 'text-violet-400' },
  ];

  return (
    <div className="space-y-8 pb-6">
      {/* Profile Hero */}
      <div className="flex flex-col items-center gap-6 rounded-2xl bg-gradient-to-b from-emerald-800/35 via-[#181818] to-[#121212] p-6 text-center sm:flex-row sm:items-end sm:text-left">
        <div
          className={`flex h-32 w-32 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${
            user?.avatarGradient || 'from-emerald-500 to-teal-700'
          } text-black shadow-2xl sm:h-40 sm:w-40`}
        >
          <User className="h-16 w-16" />
        </div>
        <div className="flex-1 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-white">Profile</p>
          <h1 className="text-3xl font-extrabold text-white sm:text-5xl">
            {user?.name || 'Guest Listener'}
          </h1>
          <p className="text-sm text-[#B3B3B3]">
            {user?.email || 'Not signed in'} • {user?.plan || 'MUSICLY Free'}
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2 sm:justify-start">
            <Link to="/settings">
              <Button variant="secondary" size="sm">
                <Settings className="h-4 w-4" />
                <span>Settings</span>
              </Button>
            </Link>
            {!user && (
              <Link to="/login">
                <Button size="sm">Log in</Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Listening Statistics */}
      <section>
        <h2 className="mb-3.5 text-xl font-bold text-white">Listening Statistics</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="rounded-xl bg-[#181818] p-4">
              <Icon className={`h-5 w-5 ${color}`} />
              <p className="mt-3 text-2xl font-bold text-white">{value}</p>
              <p className="text-xs text-[#B3B3B3]">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Public Playlists */}
      <section>
        <h2 className="mb-3.5 text-xl font-bold text-white">Public Playlists</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {playlists.map((pl) => (
            <MediaCard
              key={pl.id}
              title={pl.name}
              subtitle={`${pl.trackIds.length} songs`}
              gradient={pl.gradient}
              onClick={() => navigate(`/playlist/${pl.id}`)}
              onPlay={() => playCollection(resolveIds(pl.trackIds), 0)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
