/* ==========================================================================
   FÚTEA — MOTOR DE SINCRONIZACIÓN YOUTUBE RSS -> CLOUDFLARE D1
   Extrae clips de goles y partidos desde playlists/canales de YouTube (100% gratis)
   y archiva cada video permanentemente en D1 con metadatos deportivos.
   ========================================================================== */

function decodeXmlEntities(str = '') {
  return String(str)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .trim();
}

export function normalizePlayerName(name = '') {
  const cleaned = String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || null;
}

export function normalizeFuteaCode(raw = '') {
  const m = String(raw || '').match(/#?FT-?(\d{1,6})\b/i);
  if (!m) return null;
  const digits = m[1].padStart(4, '0');
  return `FT${digits}`;
}

export async function resolveYouTubeSource(rawInput) {
  const input = String(rawInput || '').trim();
  if (!input) {
    throw new Error('Debes proporcionar un enlace o ID de playlist o canal de YouTube.');
  }

  // 1. ID directo de Playlist (PL..., UU..., FL..., OLAK...)
  if (/^(PL|UU|FL|LL|OLAK)[A-Za-z0-9_-]{10,}$/.test(input)) {
    return {
      source_type: 'playlist',
      youtube_id: input,
      source_url: `https://www.youtube.com/playlist?list=${input}`
    };
  }

  // 2. ID directo de Canal (UC...)
  if (/^UC[A-Za-z0-9_-]{20,}$/.test(input)) {
    return {
      source_type: 'channel',
      youtube_id: input,
      source_url: `https://www.youtube.com/channel/${input}`
    };
  }

  // 3. Normalizar @handle directo
  let normalizedUrl = input;
  if (normalizedUrl.startsWith('@')) {
    normalizedUrl = `https://www.youtube.com/${normalizedUrl}`;
  } else if (!/^https?:\/\//i.test(normalizedUrl)) {
    normalizedUrl = `https://${normalizedUrl}`;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(normalizedUrl);
  } catch (_) {
    throw new Error('El enlace de YouTube no tiene un formato válido.');
  }

  // 4. URL con parámetro ?list=... (Playlist)
  const listParam = parsedUrl.searchParams.get('list');
  if (listParam && /^[A-Za-z0-9_-]{10,}$/.test(listParam)) {
    return {
      source_type: 'playlist',
      youtube_id: listParam,
      source_url: `https://www.youtube.com/playlist?list=${listParam}`
    };
  }

  // 5. URL de canal con /channel/UC...
  const channelMatch = parsedUrl.pathname.match(/\/channel\/(UC[A-Za-z0-9_-]{20,})/);
  if (channelMatch) {
    return {
      source_type: 'channel',
      youtube_id: channelMatch[1],
      source_url: `https://www.youtube.com/channel/${channelMatch[1]}`
    };
  }

  // 6. URL con @handle (ej. https://www.youtube.com/@futealab) -> Resolver UC... desde YouTube
  const handleMatch = parsedUrl.pathname.match(/\/(@[A-Za-z0-9._-]+)/);
  if (handleMatch) {
    const channelPageUrl = `https://www.youtube.com/${handleMatch[1]}`;
    const res = await fetch(channelPageUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; FuteaMediaBot/1.0)',
        'Accept-Language': 'es-ES,es;q=0.9'
      }
    });

    if (!res.ok) {
      throw new Error('No se pudo consultar el canal de YouTube. Verifica que el enlace sea público.');
    }

    const html = await res.text();
    const idMatch =
      html.match(/"channelId"\s*:\s*"(UC[A-Za-z0-9_-]{20,})"/) ||
      html.match(/"externalId"\s*:\s*"(UC[A-Za-z0-9_-]{20,})"/) ||
      html.match(/https:\/\/www\.youtube\.com\/channel\/(UC[A-Za-z0-9_-]{20,})/);

    if (!idMatch) {
      throw new Error('No fue posible detectar el ID del canal. Pega mejor el enlace de una Playlist (playlist?list=PL...).');
    }

    return {
      source_type: 'channel',
      youtube_id: idMatch[1],
      source_url: channelPageUrl
    };
  }

  throw new Error('Pega un enlace de Playlist (youtube.com/playlist?list=...) o de Canal (youtube.com/@futealab).');
}

export function parseFootballTitle(rawTitle, defaultTournament = 'Torneo FÚTEA', category = 'gol', linkHref = '', sourceName = '', description = '') {
  const original = String(rawTitle || '').trim();
  const descText = String(description || '').trim();
  const hasShortTag = /#shorts?\b/i.test(original) || /#shorts?\b/i.test(descText) || /\/shorts\//i.test(linkHref);
  const futeaCode = normalizeFuteaCode(descText) || normalizeFuteaCode(original);
  const cleanEdgePunct = (str) => String(str || '').replace(/^[\s.,;:-]+|[\s.,;:-]+$/g, '').trim();

  // Remover hashtags para dejar un título limpio
  const withoutTags = original.replace(/#[A-Za-zÀ-ÿ0-9_]+/g, '').replace(/\s{2,}/g, ' ').trim();

  // Dividir por separadores "|" (recomendado) o " - "
  const segments = withoutTags.includes('|')
    ? withoutTags.split('|').map(s => cleanEdgePunct(s)).filter(Boolean)
    : withoutTags.split(/\s+[-–—]\s+/).map(s => cleanEdgePunct(s)).filter(Boolean);

  let playerName = null;
  let matchLabel = null;
  let matchday = null;
  let tournamentName = null;
  let cleanTitle = cleanEdgePunct(segments[0] || withoutTags || original);

  const matchdayRegex = /\b(fecha\s*\d+|jornada\s*\d+|octavos(?:\s+de\s+final)?|cuartos(?:\s+de\s+final)?|semifinal(?:es)?|gran\s*final|final|fase\s*de\s*grupos)\b/i;
  const matchRegex = /([A-Za-zÀ-ÿ0-9.\s]{2,28}\s+(?:vs\.?|v\.?)\s+[A-Za-zÀ-ÿ0-9.\s]{2,28})/i;
  const playerRegex = /(?:golazo|gol|doblete|triplete|penal|tiro\s+libre|jugada|atajada)\s+(?:de\s+)?([A-Za-zÀ-ÿ0-9.\s]{2,34})/i;
  const tournamentRegex = /\b((?:torneo|copa|liga|campeonato|superliga|festival)\s+[A-Za-zÀ-ÿ0-9.\-\s]{2,36})\b/i;

  for (const seg of segments) {
    if (!playerName) {
      const pMatch = seg.match(playerRegex);
      if (pMatch) playerName = cleanEdgePunct(pMatch[1]);
    }
    if (!matchLabel) {
      const mMatch = seg.match(matchRegex);
      if (mMatch) matchLabel = cleanEdgePunct(mMatch[1]);
    }
    if (!matchday) {
      const dMatch = seg.match(matchdayRegex);
      if (dMatch) {
        const rawDay = cleanEdgePunct(dMatch[1]);
        matchday = rawDay.charAt(0).toUpperCase() + rawDay.slice(1).toLowerCase().replace(/\s+/g, ' ');
        matchday = matchday
          .replace(/^gran final$/i, 'Gran Final')
          .replace(/^fecha /i, 'Fecha ')
          .replace(/^jornada /i, 'Jornada ');
      }
    }
    if (!tournamentName) {
      const tMatch = seg.match(tournamentRegex);
      if (tMatch) tournamentName = cleanEdgePunct(tMatch[1]);
    }
  }

  // Fallback global sobre el texto completo o el nombre de la playlist si no se encontró en segmentos
  if (!matchday) {
    const dGlobal = withoutTags.match(matchdayRegex) || String(sourceName || '').match(matchdayRegex);
    if (dGlobal) {
      const rawDay = cleanEdgePunct(dGlobal[1]);
      matchday = rawDay.charAt(0).toUpperCase() + rawDay.slice(1).toLowerCase().replace(/\s+/g, ' ');
      matchday = matchday
        .replace(/^gran final$/i, 'Gran Final')
        .replace(/^fecha /i, 'Fecha ')
        .replace(/^jornada /i, 'Jornada ');
    }
  }

  return {
    clean_title: cleanTitle,
    player_name: playerName,
    player_name_norm: normalizePlayerName(playerName),
    futea_code: futeaCode,
    match_label: matchLabel,
    matchday: matchday || 'Última Fecha',
    tournament_name: cleanEdgePunct(tournamentName || defaultTournament || 'Torneo FÚTEA'),
    is_short: (category === 'gol' || hasShortTag) ? 1 : 0
  };
}

export function parseYouTubeAtomXml(xmlText) {
  const entries = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
  let match;

  while ((match = entryRegex.exec(xmlText)) !== null) {
    const block = match[1];
    const videoIdMatch = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
    const publishedMatch = block.match(/<published>([^<]+)<\/published>/);
    const linkMatch = block.match(/<link[^>]+rel="alternate"[^>]+href="([^"]+)"/);
    const thumbMatch = block.match(/<media:thumbnail[^>]+url="([^"]+)"/);
    const descMatch = block.match(/<media:description>([\s\S]*?)<\/media:description>/);

    if (!videoIdMatch) continue;

    const videoId = videoIdMatch[1].trim();
    const title = decodeXmlEntities(titleMatch ? titleMatch[1] : 'Video FÚTEA');
    const description = decodeXmlEntities(descMatch ? descMatch[1] : '');
    const publishedAt = publishedMatch ? publishedMatch[1].trim() : new Date().toISOString();
    const videoUrl = linkMatch ? decodeXmlEntities(linkMatch[1]) : `https://www.youtube.com/watch?v=${videoId}`;
    const thumbnailUrl = thumbMatch
      ? decodeXmlEntities(thumbMatch[1])
      : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

    entries.push({
      video_id: videoId,
      title,
      description,
      published_at: publishedAt,
      video_url: videoUrl,
      thumbnail_url: thumbnailUrl
    });
  }

  return entries;
}

export async function syncSourceToD1(db, source) {
  const feedUrl = source.source_type === 'playlist'
    ? `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(source.youtube_id)}`
    : `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(source.youtube_id)}`;

  const response = await fetch(feedUrl, {
    headers: {
      'User-Agent': 'FuteaMediaSync/1.0 (+https://futea.pages.dev)'
    }
  });

  if (!response.ok) {
    throw new Error(`YouTube RSS respondió ${response.status} para ${source.name}`);
  }

  const xmlText = await response.text();
  const entries = parseYouTubeAtomXml(xmlText);

  let upserted = 0;
  for (const item of entries) {
    const parsed = parseFootballTitle(
      item.title,
      source.tournament_name,
      source.category,
      item.video_url,
      source.name,
      item.description
    );

    await db.prepare(`
      INSERT INTO youtube_videos (
        video_id, source_id, title, clean_title, player_name, player_name_norm, futea_code, match_label,
        matchday, tournament_name, category, thumbnail_url, video_url, is_short, published_at, synced_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(video_id) DO UPDATE SET
        source_id = excluded.source_id,
        title = excluded.title,
        clean_title = excluded.clean_title,
        player_name = excluded.player_name,
        player_name_norm = excluded.player_name_norm,
        futea_code = excluded.futea_code,
        match_label = excluded.match_label,
        matchday = excluded.matchday,
        tournament_name = excluded.tournament_name,
        category = excluded.category,
        thumbnail_url = excluded.thumbnail_url,
        video_url = excluded.video_url,
        is_short = excluded.is_short,
        published_at = excluded.published_at,
        synced_at = CURRENT_TIMESTAMP
    `).bind(
      item.video_id,
      source.id,
      item.title,
      parsed.clean_title,
      parsed.player_name,
      parsed.player_name_norm,
      parsed.futea_code,
      parsed.match_label,
      parsed.matchday,
      parsed.tournament_name,
      source.category || 'gol',
      item.thumbnail_url,
      item.video_url,
      parsed.is_short,
      item.published_at
    ).run();

    upserted++;
  }

  await db.prepare(`
    UPDATE youtube_sources
    SET last_synced_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).bind(source.id).run();

  return { sourceId: source.id, name: source.name, syncedCount: upserted };
}

export async function syncStaleSources(db, { force = false, maxAgeMinutes = 10 } = {}) {
  const { results } = await db.prepare(`
    SELECT id, name, source_type, source_url, youtube_id, tournament_name, category, last_synced_at
    FROM youtube_sources
    WHERE is_active = 1
    ORDER BY id ASC
  `).all();

  const sources = Array.isArray(results) ? results : [];
  if (sources.length === 0) {
    return { totalSources: 0, syncedSources: 0, results: [] };
  }

  const nowMs = Date.now();
  const maxAgeMs = maxAgeMinutes * 60 * 1000;

  const dueSources = sources.filter(src => {
    if (force || !src.last_synced_at) return true;
    const lastMs = Date.parse(src.last_synced_at.includes('T') ? src.last_synced_at : `${src.last_synced_at}Z`);
    if (Number.isNaN(lastMs)) return true;
    return (nowMs - lastMs) >= maxAgeMs;
  });

  if (dueSources.length === 0) {
    return { totalSources: sources.length, syncedSources: 0, results: [] };
  }

  const settled = await Promise.allSettled(
    dueSources.map(src => syncSourceToD1(db, src))
  );

  const summary = settled.map((res, idx) => {
    if (res.status === 'fulfilled') return { ok: true, ...res.value };
    return { ok: false, sourceId: dueSources[idx].id, name: dueSources[idx].name, error: res.reason?.message || 'Error de sincronización' };
  });

  return {
    totalSources: sources.length,
    syncedSources: summary.filter(s => s.ok).length,
    results: summary
  };
}
