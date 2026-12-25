import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  Search,
  Compass,
  Bell,
  User,
  Library,
  Heart,
  LogOut,
  Sparkles,
  Settings,
  LogIn,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { useAuth } from '../../context/AuthContext';

const INITIAL_NOTIFICATIONS = [
  {
    id: 'n1',
    title: 'New Release from Luna Vance',
    body: 'Midnight Telemetry is out now.',
    time: '2h ago',
    unread: true,
  },
  {
    id: 'n2',
    title: 'Discover Weekly Updated',
    body: 'Fresh synthwave & indie picks waiting for you.',
    time: '1d ago',
    unread: true,
  },
];

export function TopBar({ onMenuClick }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, signOut } = useAuth();
  const searchInputRef = useRef(null);
  const [searchValue, setSearchValue] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);

  const unreadCount = notifications.filter((n) => n.unread).length;
  const isHome = location.pathname === '/';

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchValue(val);
    if (val.trim()) {
      navigate(`/search?q=${encodeURIComponent(val)}`);
    } else if (location.pathname === '/search') {
      navigate('/search');
    }
  };

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 bg-black px-2.5 sm:h-16 sm:gap-3 sm:px-4">
      {/* Left: Brand Logo */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="cursor-pointer focus:outline-none"
          aria-label="MUSICLY Home"
        >
          <BrandLogo showText={false} size="sm" />
        </button>
      </div>

      {/* Center: Home Button + Wide Spotify-style Search Pill */}
      <div className="flex min-w-0 max-w-xl flex-1 items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-label="Home"
          className={`hidden h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform hover:scale-105 sm:flex cursor-pointer ${
            isHome
              ? 'bg-[#242424] text-white'
              : 'bg-[#1F1F1F] text-[#B3B3B3] hover:text-white'
          }`}
        >
          <Home className="h-5 w-5" />
        </button>

        <div className="relative flex min-w-0 flex-1 items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#B3B3B3] sm:left-3.5 sm:h-5 sm:w-5" />
          <input
            ref={searchInputRef}
            type="search"
            value={searchValue}
            onChange={handleSearchChange}
            onFocus={() => {
              if (location.pathname !== '/search') navigate('/search');
            }}
            placeholder="What do you want to play?"
            className="h-9 w-full min-w-0 rounded-full border border-transparent bg-[#1F1F1F] pr-3 pl-9 text-xs text-white placeholder-[#B3B3B3] transition-colors hover:bg-[#2A2A2A] focus:border-white/40 focus:bg-[#242424] focus:outline-none sm:h-11 sm:pr-11 sm:pl-11 sm:text-sm"
          />
          <button
            type="button"
            onClick={() => navigate('/explore')}
            aria-label="Explore"
            className="absolute right-3 hidden border-l border-white/15 pl-2.5 text-[#B3B3B3] transition-colors hover:text-white sm:block cursor-pointer"
          >
            <Compass className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Right: AI Assistant + Explore Premium + Notifications + User Profile */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-2.5">
        <button
          type="button"
          onClick={() => navigate('/ai-assistant')}
          aria-label="AI Music Assistant"
          className="flex h-9 w-9 items-center justify-center rounded-full text-[#1DB954] transition-colors hover:bg-[#1F1F1F] cursor-pointer"
        >
          <Sparkles className="h-4 w-4" />
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((o) => !o);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-[#B3B3B3] transition-colors hover:scale-105 hover:text-white cursor-pointer"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#1DB954]" />
            )}
          </button>

          {notifOpen && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setNotifOpen(false)}
                aria-hidden="true"
              />
              <div className="absolute right-0 z-30 mt-2 w-72 rounded-xl border border-white/10 bg-[#242424] p-3 shadow-2xl">
                <div className="flex items-center justify-between pb-2">
                  <span className="text-xs font-bold text-white">What&apos;s New</span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-[11px] font-medium text-[#1DB954] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`rounded-lg p-2.5 text-xs ${
                        n.unread ? 'bg-[#181818]' : 'bg-transparent opacity-70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-white">{n.title}</p>
                        <span className="text-[10px] text-[#B3B3B3]">{n.time}</span>
                      </div>
                      <p className="mt-0.5 text-[#B3B3B3]">{n.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* User Profile */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((o) => !o);
              setNotifOpen(false);
            }}
            aria-label="User profile menu"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1F1F1F] p-1 transition-transform hover:scale-105 cursor-pointer"
          >
            <div className="flex h-full w-full items-center justify-center rounded-full bg-[#1DB954] text-black">
              <User className="h-4 w-4" />
            </div>
          </button>

          {profileOpen && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setProfileOpen(false)}
                aria-hidden="true"
              />
              <div className="absolute right-0 z-30 mt-2 w-52 rounded-xl border border-white/10 bg-[#242424] p-1.5 shadow-2xl">
                <div className="border-b border-white/10 px-3 py-2">
                  <p className="truncate text-xs font-semibold text-white">{user?.name || 'Guest Listener'}</p>
                  <p className="truncate text-[11px] text-[#B3B3B3]">{user?.email || 'Not signed in'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigate('/profile');
                    setProfileOpen(false);
                  }}
                  className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-white hover:bg-white/10 cursor-pointer"
                >
                  <User className="h-4 w-4 text-[#B3B3B3]" />
                  <span>Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigate('/library');
                    setProfileOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-white hover:bg-white/10 cursor-pointer"
                >
                  <Library className="h-4 w-4 text-[#B3B3B3]" />
                  <span>Your Library</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigate('/liked');
                    setProfileOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-white hover:bg-white/10 cursor-pointer"
                >
                  <Heart className="h-4 w-4 text-[#B3B3B3]" />
                  <span>Liked Songs</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigate('/settings');
                    setProfileOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-white hover:bg-white/10 cursor-pointer"
                >
                  <Settings className="h-4 w-4 text-[#B3B3B3]" />
                  <span>Settings</span>
                </button>
                <div className="my-1 border-t border-white/10" />
                {user ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await signOut();
                      setProfileOpen(false);
                      navigate('/login', { replace: true });
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-[#B3B3B3] hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Log out</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/login');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-white hover:bg-white/10 cursor-pointer"
                  >
                    <LogIn className="h-4 w-4 text-[#1DB954]" />
                    <span>Log in / Sign up</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
