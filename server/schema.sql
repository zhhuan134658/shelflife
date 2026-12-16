CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY, username text NOT NULL UNIQUE, password_hash text NOT NULL,
  nickname text NOT NULL, avatar_id uuid, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS files (
  id uuid PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mime_type text NOT NULL, content bytea NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS items (
  id text NOT NULL, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL, category_id text NOT NULL, expiry_date date NOT NULL,
  remind_days integer NOT NULL CHECK (remind_days BETWEEN 1 AND 30),
  note text NOT NULL DEFAULT '', photo_ids uuid[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);
CREATE INDEX IF NOT EXISTS items_user_expiry_idx ON items(user_id, expiry_date);
CREATE TABLE IF NOT EXISTS settings (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  default_remind_days integer NOT NULL DEFAULT 7 CHECK (default_remind_days BETWEEN 1 AND 30),
  enable_notify boolean NOT NULL DEFAULT true, theme_id text NOT NULL DEFAULT 'teal',
  custom_hue integer CHECK (custom_hue BETWEEN 0 AND 360)
);
