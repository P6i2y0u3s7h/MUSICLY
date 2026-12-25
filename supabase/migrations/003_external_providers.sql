-- 003_external_providers.sql
-- Support storing external Spotify / Audius track & artist metadata without downloading copyrighted audio

ALTER TABLE public.songs
  ADD COLUMN IF NOT EXISTS provider TEXT NOT NULL DEFAULT 'pulse',
  ADD COLUMN IF NOT EXISTS external_id TEXT,
  ADD COLUMN IF NOT EXISTS external_url TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_songs_provider_external_id
  ON public.songs (provider, external_id)
  WHERE external_id IS NOT NULL;

ALTER TABLE public.liked_songs
  ADD COLUMN IF NOT EXISTS provider TEXT NOT NULL DEFAULT 'pulse',
  ADD COLUMN IF NOT EXISTS external_id TEXT,
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::JSONB;

ALTER TABLE public.listening_history
  ADD COLUMN IF NOT EXISTS provider TEXT NOT NULL DEFAULT 'pulse',
  ADD COLUMN IF NOT EXISTS external_id TEXT,
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::JSONB;

ALTER TABLE public.followed_artists
  ADD COLUMN IF NOT EXISTS provider TEXT NOT NULL DEFAULT 'pulse',
  ADD COLUMN IF NOT EXISTS external_id TEXT,
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::JSONB;
