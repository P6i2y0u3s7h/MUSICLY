import { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, Play, PlusSquare, Check, Bot, User, Loader2 } from 'lucide-react';
import { TRACKS, ARTISTS, resolveTrackAudio } from '../data/mockCatalog';
import { api } from '../services/api';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { TrackRow } from '../components/music/TrackRow';
import { Button } from '../components/common/Button';

const EXAMPLE_PROMPTS = [
  'Create a playlist for studying',
  'Recommend relaxing songs',
  'Find energetic workout music',
  'Suggest songs similar to my favourite artist',
  'Create a Bollywood romantic playlist',
  'Recommend music for a road trip',
];

function hydrateValidatedTracks(songIds = []) {
  const validTrackMap = new Map(TRACKS.map((t) => [t.id, t]));
  return songIds
    .map((id) => validTrackMap.get(id))
    .filter(Boolean)
    .map(resolveTrackAudio);
}

function localClientFallback(prompt, likedIds) {
  const q = prompt.toLowerCase();
  const scored = TRACKS.map((t) => {
    const text = `${t.title} ${t.artist} ${t.genre}`.toLowerCase();
    let score = 0;
    for (const word of q.split(/\s+/)) {
      if (word.length > 2 && text.includes(word)) score += 2;
    }
    if (likedIds.includes(t.id)) score += 1;
    return { track: t, score };
  });
  const songs = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((s) => resolveTrackAudio(s.track));

  return {
    reply: `Here is a personalized mix curated for "${prompt}".`,
    playlistTitle: `AI: ${prompt.slice(0, 28)}`,
    playlistDescription: `Curated by MUSICLY AI for "${prompt}"`,
    mood: 'Personalized',
    songs,
  };
}

export function AiAssistantPage() {
  const { playCollection } = usePlayer();
  const {
    createPlaylist,
    addTrackToPlaylist,
    recentlyPlayedTracks,
    likedTrackIds,
    followedArtistIds,
  } = useLibrary();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [savedMessageIds, setSavedMessageIds] = useState(new Set());
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hi! I am MUSICLY AI, powered by Groq. Ask me for mood-based mixes, study playlists, workout tracks, or recommendations based on your listening history.',
      playlist: null,
    },
  ]);

  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (overrideText) => {
    const prompt = (overrideText ?? input).trim();
    if (!prompt || loading) return;

    setError('');
    setInput('');

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: prompt };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const favoriteArtists = ARTISTS.filter((a) => followedArtistIds.includes(a.id)).map(
        (a) => a.name
      );

      let data;
      try {
        data = await api.getRecommendations({
          prompt,
          listeningHistory: recentlyPlayedTracks.map((t) => `${t.title} by ${t.artist}`),
          likedSongs: likedTrackIds,
          favoriteArtists,
        });
      } catch {
        // Fallback when Express server is offline in static preview
        data = localClientFallback(prompt, likedTrackIds);
      }

      const validatedSongs =
        data.songIds && data.songIds.length > 0
          ? hydrateValidatedTracks(data.songIds)
          : (data.songs || []).filter((s) => TRACKS.some((t) => t.id === s.id)).map(resolveTrackAudio);

      const finalSongs =
        validatedSongs.length > 0
          ? validatedSongs
          : TRACKS.slice(0, 4).map(resolveTrackAudio);

      const aiMsg = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply || `Here are my recommendations for "${prompt}".`,
        playlist: {
          title: data.playlistTitle || 'MUSICLY AI Mix',
          description: data.playlistDescription || `Curated for "${prompt}"`,
          mood: data.mood || 'Personalized',
          songs: finalSongs,
        },
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      setError(err.message || 'Failed to generate recommendations. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePlaylist = (msgId, playlist) => {
    const created = createPlaylist(playlist.title, playlist.description);
    playlist.songs.forEach((song) => addTrackToPlaylist(created.id, song.id));
    setSavedMessageIds((prev) => new Set(prev).add(msgId));
  };

  return (
    <div className="mx-auto flex h-full max-w-4xl flex-col gap-4 pb-4">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-r from-[#1DB954]/20 via-[#181818] to-[#121212] p-4 sm:p-5">
        <div className="flex items-center gap-2 text-[#1DB954]">
          <Sparkles className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-wider">Groq AI Music Assistant</span>
        </div>
        <h1 className="mt-1 text-xl font-extrabold text-white sm:text-2xl">
          Chat with your personal music curator
        </h1>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {EXAMPLE_PROMPTS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => handleSend(preset)}
              disabled={loading}
              className="rounded-full bg-white/10 px-3 py-1 text-xs text-white transition-colors hover:bg-white/20 disabled:opacity-50 cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Thread */}
      <div className="flex-1 space-y-4 overflow-y-auto rounded-2xl bg-[#181818] p-4">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isSaved = savedMessageIds.has(msg.id);

          return (
            <div
              key={msg.id}
              className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1DB954] text-black">
                  <Bot className="h-4 w-4" />
                </div>
              )}

              <div
                className={`max-w-[88%] space-y-3 rounded-2xl px-4 py-3 text-sm sm:max-w-[80%] ${
                  isUser ? 'bg-[#1DB954] font-medium text-black' : 'bg-[#242424] text-white'
                }`}
              >
                <p className="leading-relaxed">{msg.text}</p>

                {msg.playlist && (
                  <div className="space-y-3 rounded-xl border border-white/10 bg-[#121212] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="inline-block rounded-full bg-[#1DB954]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#1DB954]">
                          {msg.playlist.mood}
                        </span>
                        <h3 className="mt-1 text-sm font-bold text-white">
                          {msg.playlist.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          onClick={() => playCollection(msg.playlist.songs, 0)}
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>Play</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleSavePlaylist(msg.id, msg.playlist)}
                          disabled={isSaved}
                        >
                          {isSaved ? (
                            <Check className="h-3.5 w-3.5 text-[#1DB954]" />
                          ) : (
                            <PlusSquare className="h-3.5 w-3.5" />
                          )}
                          <span>{isSaved ? 'Saved' : 'Save'}</span>
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-0.5">
                      {msg.playlist.songs.map((track, idx) => (
                        <TrackRow
                          key={track.id}
                          track={track}
                          index={idx}
                          collection={msg.playlist.songs}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {isUser && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#242424] text-white">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1DB954] text-black">
              <Bot className="h-4 w-4" />
            </div>
            <div className="flex items-center gap-2 rounded-2xl bg-[#242424] px-4 py-3 text-xs text-[#B3B3B3]">
              <Loader2 className="h-4 w-4 animate-spin text-[#1DB954]" />
              <span>Curating personalized tracks with Groq AI...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Chat Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask for a mood, genre, workout mix, or similar songs..."
          className="flex-1 rounded-full border border-white/10 bg-[#242424] px-4 py-3 text-sm text-white placeholder-[#B3B3B3] focus:border-[#1DB954] focus:outline-none"
        />
        <Button type="submit" disabled={loading || !input.trim()}>
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Send</span>
        </Button>
      </form>
    </div>
  );
}
