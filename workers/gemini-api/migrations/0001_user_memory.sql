CREATE TABLE IF NOT EXISTS user_memory (
  google_sub TEXT PRIMARY KEY,
  email TEXT,
  memory_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
