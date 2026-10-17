CREATE TABLE IF NOT EXISTS antipatterns (
  id TEXT PRIMARY KEY,
  source_ref TEXT NOT NULL UNIQUE,
  revision INTEGER NOT NULL CHECK (revision >= 1),
  payload TEXT NOT NULL CHECK (json_valid(payload)),
  created_at TEXT NOT NULL
);
