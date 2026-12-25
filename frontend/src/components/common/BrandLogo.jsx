export const BRAND_NAME = 'MUSICLY';
export const BRAND_TAGLINE = 'Your Music. Your Mood. Your Universe.';

export function BrandLogo({ showText = true, showTagline = false, size = 'md' }) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : 'h-9 w-9';

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} shrink-0 flex items-center justify-center rounded-xl bg-gradient-to-br from-[#1DB954] to-emerald-700 shadow-lg shadow-emerald-950/50`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-5 w-5 text-black"
          aria-hidden="true"
        >
          <path
            d="M3 12h3l2.5-6 3.5 12 3-8 2 2h4"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {showText && (
        <div className="flex flex-col leading-tight">
          <span className="text-xl font-extrabold tracking-wide text-white">
            {BRAND_NAME}
          </span>
          {showTagline && (
            <span className="text-[11px] font-medium tracking-wide text-[#B3B3B3]">
              {BRAND_TAGLINE}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
