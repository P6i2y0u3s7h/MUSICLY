-- seed.sql
-- Initial sample catalog for Pulse Music Streaming

INSERT INTO public.artists (id, name, genre, bio, monthly_listeners, accent_color)
VALUES
  ('11111111-1111-1111-1111-111111111101', 'Luna Vance', 'Synthwave', 'Atmospheric electronic producer blending analog synths with late-night cityscapes.', '4.8M', '#1DB954'),
  ('11111111-1111-1111-1111-111111111102', 'Kairo & The Echoes', 'Indie Electronic', 'Warm indie grooves, crisp percussion, and dreamy vocal textures.', '3.2M', '#8B5CF6'),
  ('11111111-1111-1111-1111-111111111103', 'Sora Takahashi', 'Lo-Fi Beats', 'Tokyo-based beatmaker crafting dusty vinyl loops and nocturnal study soundtracks.', '6.1M', '#F59E0B')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.albums (id, artist_id, title, release_year, album_type, is_new_release)
VALUES
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111101', 'Midnight Telemetry', 2026, 'Album', TRUE),
  ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111102', 'Chromatic Drift', 2026, 'Album', TRUE),
  ('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111103', 'Shibuya After Hours', 2025, 'LP', FALSE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.songs (id, artist_id, album_id, title, genre, duration_seconds, audio_url, is_trending)
VALUES
  ('33333333-3333-3333-3333-333333333301', '11111111-1111-1111-1111-111111111101', '22222222-2222-2222-2222-222222222201', 'Neon Horizon', 'Synthwave', 32, 'https://example.supabase.co/storage/v1/object/public/audio-tracks/neon-horizon.mp3', TRUE),
  ('33333333-3333-3333-3333-333333333302', '11111111-1111-1111-1111-111111111103', '22222222-2222-2222-2222-222222222203', 'Glass Rain', 'Lo-Fi Beats', 28, 'https://example.supabase.co/storage/v1/object/public/audio-tracks/glass-rain.mp3', TRUE),
  ('33333333-3333-3333-3333-333333333303', '11111111-1111-1111-1111-111111111102', '22222222-2222-2222-2222-222222222202', 'Parallel Hearts', 'Indie Electronic', 34, 'https://example.supabase.co/storage/v1/object/public/audio-tracks/parallel-hearts.mp3', TRUE)
ON CONFLICT (id) DO NOTHING;
