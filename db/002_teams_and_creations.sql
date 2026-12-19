DROP TABLE IF EXISTS videos;

CREATE TABLE IF NOT EXISTS creations (
  id uuid PRIMARY KEY,
  org_id text NOT NULL,
  user_id text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('video', 'image-video', 'motion', 'image', 'speech')),
  model text NOT NULL,
  prompt text NOT NULL,
  duration integer,
  aspect_ratio text,
  source_key text,
  status text NOT NULL CHECK (status IN ('queued', 'generating', 'completed', 'failed')),
  run_id text,
  object_key text,
  media_type text,
  error text,
  credits_charged integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS creations_org_created_idx ON creations (org_id, created_at DESC);

CREATE TABLE IF NOT EXISTS org_credit_accounts (
  org_id text PRIMARY KEY,
  balance integer NOT NULL DEFAULT 0 CHECK (balance >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS org_credit_ledger (
  id bigserial PRIMARY KEY,
  org_id text NOT NULL REFERENCES org_credit_accounts(org_id),
  amount integer NOT NULL CHECK (amount <> 0),
  reason text NOT NULL,
  reference text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS org_credit_ledger_org_created_idx ON org_credit_ledger (org_id, created_at DESC);
