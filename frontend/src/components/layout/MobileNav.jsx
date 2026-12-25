import { NavLink } from 'react-router-dom';
import { Home, Search, Library, Heart } from 'lucide-react';

const items = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/search', label: 'Search', icon: Search },
  { to: '/library', label: 'Library', icon: Library },
  { to: '/liked', label: 'Liked', icon: Heart },
];

export function MobileNav() {
  return (
    <nav
      aria-label="Mobile navigation"
      className="flex h-14 shrink-0 items-center justify-around border-t border-white/10 bg-black px-2 lg:hidden"
    >
      {items.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `flex min-w-[60px] flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors ${
              isActive ? 'text-white' : 'text-[#B3B3B3] hover:text-white'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon className={`h-5 w-5 ${isActive ? 'text-[#1DB954]' : ''}`} />
              <span>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
