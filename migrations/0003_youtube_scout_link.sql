-- Migración 0003: Vínculo directo YouTube <-> Fútea Scout (Código #FT + Nombre Normalizado)
-- Cloudflare D1 (SQLite)

ALTER TABLE youtube_videos ADD COLUMN futea_code TEXT;
ALTER TABLE youtube_videos ADD COLUMN player_name_norm TEXT;

CREATE INDEX IF NOT EXISTS idx_yt_videos_futea_code ON youtube_videos(futea_code);
CREATE INDEX IF NOT EXISTS idx_yt_videos_player_norm ON youtube_videos(player_name_norm);
