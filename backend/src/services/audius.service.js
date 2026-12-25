const AUDIUS_DISCOVERY_API = 'https://api.audius.co/v1';

function mapAudiusTrack(t) {
  return {
    id: `audius-${t.id}`,
    externalId: t.id,
    provider: 'audius',
    title: t.title,
    artist: t.user?.name || 'Audius Artist',
    artistId: t.user?.id ? `audius-artist-${t.user.id}` : '',
    album: t.mood || t.genre || 'Audius Stream',
    genre: t.genre || 'Electronic',
    duration: t.duration || 180,
    imageUrl: t.artwork?.['480x480'] || t.artwork?.['150x150'] || '',
    audioUrl: `${AUDIUS_DISCOVERY_API}/tracks/${t.id}/stream?app_name=PulseMusicApp`,
    playable: true,
    plays: String(t.play_count || 0),
  };
}

export async function searchAudiusTracks(query, limit = 10) {
  const q = query.trim();
  if (!q) return [];

  const params = new URLSearchParams({
    query: q,
    app_name: 'PulseMusicApp',
  });

  const res = await fetch(`${AUDIUS_DISCOVERY_API}/tracks/search?${params.toString()}`);
  if (!res.ok) return [];

  const json = await res.json().catch(() => ({ data: [] }));
  return (json.data || []).slice(0, limit).map(mapAudiusTrack);
}

export async function getAudiusTrending(limit = 10) {
  const params = new URLSearchParams({
    app_name: 'PulseMusicApp',
    limit: String(Math.min(20, Math.max(1, Number(limit) || 10))),
  });

  const res = await fetch(`${AUDIUS_DISCOVERY_API}/tracks/trending?${params.toString()}`);
  if (!res.ok) return [];

  const json = await res.json().catch(() => ({ data: [] }));
  return (json.data || []).slice(0, limit).map(mapAudiusTrack);
}
