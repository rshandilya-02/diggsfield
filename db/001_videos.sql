CREATE TABLE IF NOT EXISTS videos (
  id uuid PRIMARY KEY,
  user_id text NOT NULL,
  prompt text NOT NULL,
  duration integer NOT NULL,
  aspect_ratio text NOT NULL,
  status text NOT NULL CHECK (status IN ('queued', 'generating', 'completed', 'failed')),
  run_id text,
  object_key text,
  media_type text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS videos_user_created_idx ON videos (user_id, created_at DESC);
