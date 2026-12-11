-- Migración 0002: Automatización de Playlists de YouTube y Archivo Histórico de Goles
-- Cloudflare D1 (SQLite)

-- 1. Fuentes configurables de YouTube (Playlists por Torneo/Copa o Canal @futealab)
CREATE TABLE IF NOT EXISTS youtube_sources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    source_type TEXT NOT NULL DEFAULT 'playlist', -- 'playlist' | 'channel'
    source_url TEXT NOT NULL,
    youtube_id TEXT UNIQUE NOT NULL,
    tournament_name TEXT NOT NULL DEFAULT 'Torneo FÚTEA',
    category TEXT NOT NULL DEFAULT 'gol', -- 'gol' | 'partido' | 'academy'
    is_active INTEGER DEFAULT 1,
    last_synced_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Archivo permanente de goles y videos sincronizados desde YouTube
-- (Garantiza que ningún gol se pierda cuando el feed RSS de 15 videos rote)
CREATE TABLE IF NOT EXISTS youtube_videos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    video_id TEXT UNIQUE NOT NULL,
    source_id INTEGER,
    title TEXT NOT NULL,
    clean_title TEXT NOT NULL,
    player_name TEXT,
    match_label TEXT,
    matchday TEXT NOT NULL DEFAULT 'Última Fecha',
    tournament_name TEXT NOT NULL DEFAULT 'Torneo FÚTEA',
    category TEXT NOT NULL DEFAULT 'gol',
    thumbnail_url TEXT NOT NULL,
    video_url TEXT NOT NULL,
    is_short INTEGER DEFAULT 1,
    published_at DATETIME NOT NULL,
    synced_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (source_id) REFERENCES youtube_sources(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_yt_sources_active ON youtube_sources(is_active);
CREATE INDEX IF NOT EXISTS idx_yt_videos_tournament ON youtube_videos(tournament_name);
CREATE INDEX IF NOT EXISTS idx_yt_videos_matchday ON youtube_videos(matchday);
CREATE INDEX IF NOT EXISTS idx_yt_videos_category ON youtube_videos(category);
CREATE INDEX IF NOT EXISTS idx_yt_videos_published ON youtube_videos(published_at DESC);
