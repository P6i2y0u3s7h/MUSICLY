import { motion } from 'framer-motion';
import { Play, Pause } from 'lucide-react';
import { Artwork } from './Artwork';
import { ProviderBadge } from './ProviderBadge';

export function MediaCard({
  title,
  subtitle,
  imageUrl,
  gradient,
  badge,
  badgeColor,
  provider,
  variant = 'square',
  isActive = false,
  isPlaying = false,
  onPlay,
  onClick,
}) {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18 }}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
      className="group relative flex cursor-pointer flex-col rounded-lg bg-[#181818]/60 p-3 transition-colors duration-200 hover:bg-[#242424] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1DB954]"
    >
      <div className="relative mb-3 w-full">
        <Artwork
          imageUrl={imageUrl}
          gradient={gradient}
          title={title}
          badge={badge}
          badgeColor={badgeColor}
          variant={variant}
          size="md"
        />

        {onPlay && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlay();
            }}
            aria-label={isActive && isPlaying ? `Pause ${title}` : `Play ${title}`}
            className={`absolute right-2 bottom-2 flex h-11 w-11 items-center justify-center rounded-full bg-[#1DB954] text-black shadow-xl shadow-black/60 transition-all duration-200 hover:scale-105 hover:bg-[#1ed760] cursor-pointer ${
              isActive
                ? 'translate-y-0 opacity-100'
                : 'translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100'
            }`}
          >
            {isActive && isPlaying ? (
              <Pause className="h-5 w-5 fill-current" />
            ) : (
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            )}
          </button>
        )}
      </div>

      <div className="flex items-center justify-between gap-2">
        <h3 className="truncate text-sm font-semibold text-white">{title}</h3>
        <ProviderBadge provider={provider} />
      </div>
      {subtitle && (
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#B3B3B3]">
          {subtitle}
        </p>
      )}
    </motion.div>
  );
}
