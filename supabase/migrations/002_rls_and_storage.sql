-- 002_rls_and_storage.sql
-- Row Level Security Policies & Storage Buckets

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.songs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playlist_songs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.liked_songs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listening_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.followed_artists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

-- Public read access to published music metadata
CREATE POLICY "Public read published artists"
  ON public.artists FOR SELECT
  USING (is_published = TRUE);

CREATE POLICY "Public read published albums"
  ON public.albums FOR SELECT
  USING (is_published = TRUE);

CREATE POLICY "Public read published songs"
  ON public.songs FOR SELECT
  USING (is_published = TRUE);

-- Profiles: users can view and update only their own profile
CREATE POLICY "Users read own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Playlists: public playlists readable by all; private & mutations scoped to owner
CREATE POLICY "Read public or own playlists"
  ON public.playlists FOR SELECT
  USING (is_public = TRUE OR auth.uid() = user_id);

CREATE POLICY "Users create own playlists"
  ON public.playlists FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own playlists"
  ON public.playlists FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users delete own playlists"
  ON public.playlists FOR DELETE
  USING (auth.uid() = user_id);

-- Playlist songs: readable if playlist is accessible; writable only by playlist owner
CREATE POLICY "Read accessible playlist songs"
  ON public.playlist_songs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.playlists p
      WHERE p.id = playlist_id AND (p.is_public = TRUE OR p.user_id = auth.uid())
    )
  );

CREATE POLICY "Manage own playlist songs"
  ON public.playlist_songs FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.playlists p
      WHERE p.id = playlist_id AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.playlists p
      WHERE p.id = playlist_id AND p.user_id = auth.uid()
    )
  );

-- Liked songs: strictly private to owner
CREATE POLICY "Users manage own liked songs"
  ON public.liked_songs FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Listening history: strictly private to owner
CREATE POLICY "Users manage own listening history"
  ON public.listening_history FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Followed artists: strictly private to owner
CREATE POLICY "Users manage own followed artists"
  ON public.followed_artists FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- User settings: strictly private to owner
CREATE POLICY "Users manage own settings"
  ON public.user_settings FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Storage Buckets
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('album-artwork', 'album-artwork', TRUE),
  ('artist-images', 'artist-images', TRUE),
  ('profile-images', 'profile-images', TRUE),
  ('audio-tracks', 'audio-tracks', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Public read access for media buckets
CREATE POLICY "Public read media buckets"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('album-artwork', 'artist-images', 'profile-images', 'audio-tracks'));

-- Authenticated users can upload/update/delete their own profile images
CREATE POLICY "Users manage own profile images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'profile-images'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

CREATE POLICY "Users update own profile images"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'profile-images'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

CREATE POLICY "Users delete own profile images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'profile-images'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );
