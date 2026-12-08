CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  short_description TEXT DEFAULT '',
  description TEXT DEFAULT '',
  instructions TEXT DEFAULT '',
  controls TEXT DEFAULT '',
  thumbnail_url TEXT DEFAULT '',
  cover_url TEXT DEFAULT '',
  embed_url TEXT DEFAULT '',
  game_url TEXT DEFAULT '',
  device_support TEXT DEFAULT '',
  orientation TEXT DEFAULT '',
  language TEXT DEFAULT 'en',
  categories_json TEXT DEFAULT '[]',
  tags_json TEXT DEFAULT '[]',
  is_published INTEGER NOT NULL DEFAULT 1,
  is_featured INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_games_published_sort ON games(is_published, sort_order);
CREATE INDEX IF NOT EXISTS idx_games_slug ON games(slug);
CREATE INDEX IF NOT EXISTS idx_games_title ON games(title);

CREATE TABLE IF NOT EXISTS site_settings (
  setting_key TEXT PRIMARY KEY,
  setting_value TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO site_settings(setting_key,setting_value) VALUES ('ads','{"enabled":false,"publisherId":"","slots":[]}');
