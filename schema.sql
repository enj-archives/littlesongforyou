CREATE TABLE IF NOT EXISTS dedications (
  id TEXT PRIMARY KEY,
  recipient TEXT NOT NULL,
  sender TEXT NOT NULL,
  message TEXT NOT NULL,
  spotify_track_id TEXT NOT NULL,
  spotify_url TEXT NOT NULL,
  preview_url TEXT NOT NULL DEFAULT '',
  song_title TEXT NOT NULL,
  artist TEXT NOT NULL,
  cover_image TEXT NOT NULL DEFAULT '',
  tone TEXT NOT NULL DEFAULT 'ivory',
  created_at_ms INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS songs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  artist TEXT NOT NULL,
  cover_image TEXT NOT NULL DEFAULT '',
  preview_url TEXT NOT NULL DEFAULT '',
  spotify_url TEXT NOT NULL,
  used_count INTEGER NOT NULL DEFAULT 1,
  updated_at_ms INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS feedback (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  topic TEXT NOT NULL,
  note TEXT NOT NULL,
  created_at_ms INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  note_link TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  created_at_ms INTEGER NOT NULL
);
