import { Link } from 'react-router-dom';

const FOOTER_COLUMNS = [
  {
    heading: 'Company',
    links: [
      { label: 'About MUSICLY', to: '/' },
      { label: 'Explore Catalog', to: '/explore' },
      { label: 'AI Curator', to: '/ai-assistant' },
    ],
  },
  {
    heading: 'Communities',
    links: [
      { label: 'For Artists', to: '/explore' },
      { label: 'Trending Music', to: '/' },
      { label: 'Your Library', to: '/library' },
      { label: 'Liked Songs', to: '/liked' },
    ],
  },
  {
    heading: 'Useful links',
    links: [
      { label: 'Search', to: '/search' },
      { label: 'Recently Played', to: '/recent' },
      { label: 'User Profile', to: '/profile' },
      { label: 'Settings', to: '/settings' },
    ],
  },
];

export function MainFooter() {
  return (
    <footer className="mt-12 border-t border-white/10 pt-10 pb-8 text-xs text-[#B3B3B3]">
      <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
        {FOOTER_COLUMNS.map((col) => (
          <div key={col.heading} className="space-y-2.5">
            <h3 className="text-sm font-bold text-white">{col.heading}</h3>
            <ul className="space-y-2">
              {col.links.map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className="transition-colors hover:text-white hover:underline"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {/* Social Links */}
        <div className="flex items-start gap-3 sm:justify-end">
          <a
            href="#instagram"
            onClick={(e) => e.preventDefault()}
            aria-label="Instagram"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#242424] text-white transition-colors hover:bg-white/25"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="2" width="20" height="20" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
            </svg>
          </a>
          <a
            href="#x"
            onClick={(e) => e.preventDefault()}
            aria-label="X"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#242424] text-white transition-colors hover:bg-white/25"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </a>
          <a
            href="#facebook"
            onClick={(e) => e.preventDefault()}
            aria-label="Facebook"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#242424] text-white transition-colors hover:bg-white/25"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 4v2.2H8v3h2.5V21h3z" />
            </svg>
          </a>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#B3B3B3]">
        <div className="flex flex-wrap gap-4">
          <Link to="/settings" className="hover:text-white">Settings</Link>
          <Link to="/profile" className="hover:text-white">Account</Link>
          <Link to="/explore" className="hover:text-white">Explore</Link>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span>© 2026 MUSICLY</span>
          <span className="hidden text-white/25 sm:inline">•</span>
          <span className="text-[#8a8a8a]">Your Music. Your Mood. Your Universe.</span>
        </div>
      </div>
    </footer>
  );
}
