import { groq } from '../config/groq.js';
import { env } from '../config/env.js';
import { supabase } from '../config/supabase.js';

// Canonical fallback catalog metadata (used only when Supabase is unconfigured)
const FALLBACK_CATALOG = [
  { id: 'track-1', title: 'Neon Horizon', artist: 'Luna Vance', genre: 'Synthwave', mood: 'energetic night drive' },
  { id: 'track-2', title: 'Glass Rain', artist: 'Sora Takahashi', genre: 'Lo-Fi Beats', mood: 'relaxing study focus' },
  { id: 'track-3', title: 'Velvet Static', artist: 'Mira Solis', genre: 'R&B / Soul', mood: 'romantic chill evening' },
  { id: 'track-4', title: 'Parallel Hearts', artist: 'Kairo & The Echoes', genre: 'Indie Electronic', mood: 'road trip upbeat' },
  { id: 'track-5', title: 'Solaris Drift', artist: 'Nero Meridian', genre: 'Melodic House', mood: 'workout energetic' },
  { id: 'track-6', title: 'Silver Echo', artist: 'Vespera', genre: 'Ambient Pop', mood: 'relaxing study calm' },
  { id: 'track-7', title: 'Night Drive 94', artist: 'Luna Vance', genre: 'Synthwave', mood: 'road trip retro' },
  { id: 'track-8', title: 'Paper Lanterns', artist: 'Sora Takahashi', genre: 'Lo-Fi Beats', mood: 'studying relaxing chill' },
  { id: 'track-9', title: 'Amber Tide', artist: 'Mira Solis', genre: 'R&B / Soul', mood: 'romantic bollywood soul' },
  { id: 'track-10', title: 'Orbiting You', artist: 'Kairo & The Echoes', genre: 'Indie Electronic', mood: 'upbeat discovery' },
];

async function loadAvailableSongs() {
  if (supabase) {
    const { data, error } = await supabase
      .from('songs')
      .select('id, title, genre, audio_url, duration_seconds, artist:artists(id, name)')
      .eq('is_published', true)
      .limit(50);

    if (!error && data?.length) {
      return data.map((s) => ({
        id: s.id,
        title: s.title,
        artist: s.artist?.name || 'Unknown Artist',
        genre: s.genre,
        audio_url: s.audio_url,
        duration_seconds: s.duration_seconds,
      }));
    }
  }
  return FALLBACK_CATALOG;
}

function localFallbackSelection(prompt, availableSongs, likedSongIds = []) {
  const q = prompt.toLowerCase();
  const scored = availableSongs.map((song) => {
    const text = `${song.title} ${song.artist} ${song.genre} ${song.mood || ''}`.toLowerCase();
    let score = 0;
    for (const word of q.split(/\s+/)) {
      if (word.length > 2 && text.includes(word)) score += 2;
    }
    if (likedSongIds.includes(song.id)) score += 1;
    return { song, score };
  });

  const ranked = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((s) => s.song);

  return {
    reply: `Here is a curated mix from our catalog tailored to "${prompt}".`,
    playlistTitle: `AI Mix: ${prompt.slice(0, 32)}`,
    playlistDescription: `Generated for "${prompt}"`,
    mood: 'Curated',
    songIds: ranked.map((s) => s.id),
    source: 'catalog-fallback',
  };
}

export async function generateRecommendations(req, res, next) {
  try {
    const { prompt, listeningHistory = [], likedSongs = [], favoriteArtists = [] } = req.body || {};

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Please provide a music request prompt.',
      });
    }

    const availableSongs = await loadAvailableSongs();
    const validIds = new Set(availableSongs.map((s) => s.id));

    if (!groq) {
      const fallback = localFallbackSelection(prompt, availableSongs, likedSongs);
      return res.status(200).json({
        ...fallback,
        model: 'local-fallback',
        songs: availableSongs.filter((s) => fallback.songIds.includes(s.id)),
      });
    }

    const systemPrompt = [
      'You are Pulse AI, a music curation assistant.',
      'You MUST ONLY select song IDs from the provided AVAILABLE_SONGS list.',
      'Never invent song IDs, titles, or audio URLs.',
      'Return valid JSON with exact keys:',
      '{"reply": string, "playlistTitle": string, "playlistDescription": string, "mood": string, "songIds": string[]}',
    ].join(' ');

    const userContext = JSON.stringify({
      request: prompt.trim(),
      listeningHistory: listeningHistory.slice(0, 10),
      likedSongs: likedSongs.slice(0, 10),
      favoriteArtists: favoriteArtists.slice(0, 5),
      AVAILABLE_SONGS: availableSongs.map((s) => ({
        id: s.id,
        title: s.title,
        artist: s.artist,
        genre: s.genre,
      })),
    });

    const completion = await groq.chat.completions.create({
      model: env.groqModel,
      temperature: 0.6,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContext },
      ],
    });

    const rawContent = completion.choices?.[0]?.message?.content || '{}';
    let parsed;
    try {
      parsed = JSON.parse(rawContent);
    } catch {
      parsed = {};
    }

    // Strictly validate AI-returned song IDs against actual database songs
    const validatedIds = Array.isArray(parsed.songIds)
      ? parsed.songIds.filter((id) => validIds.has(id))
      : [];

    const finalIds =
      validatedIds.length > 0
        ? validatedIds
        : availableSongs.slice(0, 4).map((s) => s.id);

    const songs = availableSongs.filter((s) => finalIds.includes(s.id));

    return res.status(200).json({
      source: 'groq',
      model: env.groqModel,
      reply: parsed.reply || `Here are my recommendations for "${prompt.trim()}".`,
      playlistTitle: parsed.playlistTitle || 'Pulse AI Mix',
      playlistDescription: parsed.playlistDescription || `Curated for "${prompt.trim()}"`,
      mood: parsed.mood || 'Personalized',
      songIds: finalIds,
      songs,
    });
  } catch (err) {
    return next(err);
  }
}
