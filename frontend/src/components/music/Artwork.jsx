import { useState, useEffect } from 'react';
import { Disc3, Music, Heart, Clock } from 'lucide-react';

export function Artwork({
  imageUrl = '',
  gradient = 'from-emerald-500 via-teal-700 to-zinc-950',
  title = '',
  badge = '',
  badgeColor = 'bg-[#1DB954]',
  variant = 'square', // 'square' | 'circle' | 'liked' | 'recent'
  size = 'md', // 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  className = '',
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [imageUrl]);

  const sizeMap = {
    xs: 'h-10 w-10',
    sm: 'h-12 w-12',
    md: 'w-full aspect-square',
    lg: 'h-44 w-44 sm:h-52 sm:w-52',
    xl: 'h-64 w-64 sm:h-72 sm:w-72',
  };

  const radius = variant === 'circle' ? 'rounded-full' : 'rounded-md';

  if (variant === 'liked') {
    return (
      <div
        className={`${sizeMap[size]} ${radius} relative flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-[#450af5] via-[#6b46f5] to-[#c4efd9] shadow-lg ${className}`}
      >
        <Heart className="h-[44%] w-[44%] fill-white text-white drop-shadow" />
      </div>
    );
  }

  if (variant === 'recent') {
    return (
      <div
        className={`${sizeMap[size]} ${radius} relative flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-500 via-teal-700 to-zinc-900 shadow-lg ${className}`}
      >
        <Clock className="h-[44%] w-[44%] text-white drop-shadow" />
      </div>
    );
  }

  return (
    <div
      className={`${sizeMap[size]} ${radius} relative flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br ${gradient} shadow-lg ${className}`}
    >
      {imageUrl && !imgError ? (
        <img
          src={imageUrl}
          alt={title || 'Cover artwork'}
          loading="lazy"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.22),transparent_60%)]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
          {variant === 'circle' ? (
            <span className="relative text-xl font-bold tracking-tight text-white/90 drop-shadow">
              {title ? title.slice(0, 2).toUpperCase() : <Music className="h-6 w-6" />}
            </span>
          ) : (
            <Disc3 className="relative h-1/3 w-1/3 text-white/80 drop-shadow" />
          )}
        </>
      )}

      {badge && (
        <div
          className={`absolute right-2 bottom-2 left-2 rounded-sm ${badgeColor} px-2 py-0.5 text-[11px] font-bold text-black shadow`}
        >
          <span className="line-clamp-1">{badge}</span>
        </div>
      )}
    </div>
  );
}
