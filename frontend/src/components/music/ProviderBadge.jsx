export function ProviderBadge({ provider }) {
  if (!provider || provider === 'pulse') return null;

  if (provider === 'spotify') {
    return (
      <span className="inline-flex shrink-0 items-center rounded-full bg-[#1DB954]/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1DB954]">
        Spotify
      </span>
    );
  }

  if (provider === 'audius') {
    return (
      <span className="inline-flex shrink-0 items-center rounded-full bg-purple-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-300">
        Audius
      </span>
    );
  }

  return null;
}
