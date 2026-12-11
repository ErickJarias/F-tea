/* ==========================================================================
   FÚTEA — API PÚBLICA DE GOLES Y VIDEOS YOUTUBE (CLOUDFLARE D1 + EDGE CACHE)
   Cumple SKILL 4 (cloudflare-d1-api): onRequestGet, sentencias preparadas .bind(),
   paginación por cursor sin OFFSET, CORS seguro para Fútea Score/Scout y Response.json().
   ========================================================================== */

import { syncStaleSources, normalizePlayerName, normalizeFuteaCode } from '../_shared/youtube-sync.js';

function buildCorsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const allowedOrigins = [
    'https://futea-score.pages.dev',
    'https://futea.pages.dev',
    'http://localhost:3000',
    'http://localhost:8788',
    'http://127.0.0.1:8788'
  ];

  // Permitir previews oficiales de Cloudflare Pages (*.futea-score.pages.dev y *.futea.pages.dev)
  const isPreviewAllowed =
    /^https:\/\/[a-z0-9-]+\.futea-score\.pages\.dev$/i.test(origin) ||
    /^https:\/\/[a-z0-9-]+\.futea\.pages\.dev$/i.test(origin);

  const allowOrigin = (allowedOrigins.includes(origin) || isPreviewAllowed)
    ? origin
    : 'https://futea-score.pages.dev';

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin'
  };
}

export async function onRequestOptions(context) {
  return new Response(null, {
    status: 204,
    headers: buildCorsHeaders(context.request)
  });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const corsHeaders = buildCorsHeaders(request);

  try {
    const url = new URL(request.url);
    const category = (url.searchParams.get('category') || 'all').trim();
    const tournament = (url.searchParams.get('tournament') || 'all').trim();
    const matchday = (url.searchParams.get('matchday') || 'all').trim();
    const query = (url.searchParams.get('q') || '').trim();
    const playerParam = (url.searchParams.get('player') || '').trim();
    const codeParam = (url.searchParams.get('code') || '').trim();
    const cursorParam = url.searchParams.get('cursor') ?? '0';
    const limitParam = url.searchParams.get('limit') ?? '16';

    const cursor = Number.parseInt(cursorParam, 10);
    const limit = Number.parseInt(limitParam, 10);

    if (Number.isNaN(cursor) || cursor < 0 || Number.isNaN(limit) || limit < 1 || limit > 50) {
      return Response.json(
        { success: false, error: 'Parámetros inválidos (cursor >= 0, 1 <= limit <= 50).' },
        { status: 400, headers: corsHeaders }
      );
    }

    const responseHeaders = {
      ...corsHeaders,
      'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=900'
    };

    if (!env.DB) {
      return Response.json(
        {
          success: true,
          data: {
            sourcesCount: 0,
            latestMatchday: 'Última Fecha',
            latestGoals: [],
            videos: [],
            tournaments: [],
            matchdays: [],
            nextCursor: null,
            hasMore: false
          }
        },
        { status: 200, headers: responseHeaders }
      );
    }

    // 1. Auto-sincronización inteligente (solo corre si pasaron >= 10 min desde la última)
    try {
      await syncStaleSources(env.DB, { force: false, maxAgeMinutes: 10 });
    } catch (_) {
      // Si YouTube falla temporalmente, servimos los videos ya archivados en D1
    }

    // 2. Verificar cantidad de fuentes activas
    const sourcesRow = await env.DB.prepare(
      'SELECT COUNT(*) AS total FROM youtube_sources WHERE is_active = 1'
    ).first();
    const sourcesCount = Number(sourcesRow?.total || 0);

    // 3. Bloque A: Goles de la Última Fecha (solo necesario si no es una consulta específica de jugador)
    const isScoutPlayerQuery = Boolean(playerParam || codeParam);
    let latestMatchday = 'Última Fecha';
    let latestTournament = null;
    let latestGoals = [];

    if (!isScoutPlayerQuery) {
      const latestGoalRow = await env.DB.prepare(`
        SELECT matchday, tournament_name
        FROM youtube_videos
        WHERE category = 'gol'
        ORDER BY published_at DESC, id DESC
        LIMIT 1
      `).first();

      if (latestGoalRow) {
        latestMatchday = latestGoalRow.matchday || 'Última Fecha';
        latestTournament = latestGoalRow.tournament_name || null;

        const { results: latestByDay } = await env.DB.prepare(`
          SELECT id, video_id, title, clean_title, player_name, futea_code, match_label, matchday,
                 tournament_name, category, thumbnail_url, video_url, is_short, published_at
          FROM youtube_videos
          WHERE category = 'gol' AND matchday = ? AND tournament_name = ?
          ORDER BY published_at DESC, id DESC
          LIMIT 8
        `).bind(latestGoalRow.matchday, latestGoalRow.tournament_name).all();

        latestGoals = Array.isArray(latestByDay) ? latestByDay : [];

        if (latestGoals.length < 3) {
          const { results: fallbackLatest } = await env.DB.prepare(`
            SELECT id, video_id, title, clean_title, player_name, futea_code, match_label, matchday,
                   tournament_name, category, thumbnail_url, video_url, is_short, published_at
            FROM youtube_videos
            WHERE category = 'gol'
            ORDER BY published_at DESC, id DESC
            LIMIT 6
          `).all();
          latestGoals = Array.isArray(fallbackLatest) ? fallbackLatest : latestGoals;
        }
      }
    }

    // 4. Listado de Torneos / Copas disponibles con conteo de clips
    const { results: tournamentRows } = await env.DB.prepare(`
      SELECT tournament_name AS name, COUNT(*) AS count
      FROM youtube_videos
      GROUP BY tournament_name
      ORDER BY MAX(published_at) DESC
    `).all();
    const tournaments = Array.isArray(tournamentRows) ? tournamentRows : [];

    // 5. Listado de Fechas disponibles (filtrado por torneo si se eligió uno)
    let matchdayRows;
    if (tournament && tournament !== 'all') {
      const res = await env.DB.prepare(`
        SELECT matchday AS name, COUNT(*) AS count
        FROM youtube_videos
        WHERE tournament_name = ?
        GROUP BY matchday
        ORDER BY MAX(published_at) DESC
      `).bind(tournament).all();
      matchdayRows = res.results;
    } else {
      const res = await env.DB.prepare(`
        SELECT matchday AS name, COUNT(*) AS count
        FROM youtube_videos
        GROUP BY matchday
        ORDER BY MAX(published_at) DESC
      `).all();
      matchdayRows = res.results;
    }
    const matchdays = Array.isArray(matchdayRows) ? matchdayRows : [];

    // 6. Bloque B: Archivo Filtrado (incluye consulta Fútea Scout por ?code= y/o ?player=)
    const whereClauses = [];
    const bindings = [];

    if (cursor > 0) {
      whereClauses.push('id < ?');
      bindings.push(cursor);
    }
    if (category && category !== 'all') {
      whereClauses.push('category = ?');
      bindings.push(category);
    }
    if (tournament && tournament !== 'all') {
      whereClauses.push('tournament_name = ?');
      bindings.push(tournament);
    }
    if (matchday && matchday !== 'all') {
      whereClauses.push('matchday = ?');
      bindings.push(matchday);
    }

    // Filtro inteligente para Fútea Scout:
    // - Si llegan ?code=FT0042 y ?player=Daniel Rovira: prioriza coincidencia exacta por futea_code,
    //   y para clips antiguos sin código hace match exacto por nombre normalizado sin tildes.
    const normCode = normalizeFuteaCode(codeParam);
    const normPlayer = normalizePlayerName(playerParam);

    if (normCode && normPlayer) {
      whereClauses.push('(futea_code = ? OR (futea_code IS NULL AND player_name_norm = ?))');
      bindings.push(normCode, normPlayer);
    } else if (normCode) {
      whereClauses.push('futea_code = ?');
      bindings.push(normCode);
    } else if (normPlayer) {
      whereClauses.push('(player_name_norm = ? OR player_name_norm LIKE ?)');
      bindings.push(normPlayer, `%${normPlayer}%`);
    }

    if (query) {
      const likePattern = `%${query}%`;
      const normQ = normalizePlayerName(query);
      if (normQ) {
        whereClauses.push('(title LIKE ? OR player_name LIKE ? OR player_name_norm LIKE ? OR match_label LIKE ? OR tournament_name LIKE ? OR matchday LIKE ?)');
        bindings.push(likePattern, likePattern, `%${normQ}%`, likePattern, likePattern, likePattern);
      } else {
        whereClauses.push('(title LIKE ? OR player_name LIKE ? OR match_label LIKE ? OR tournament_name LIKE ? OR matchday LIKE ?)');
        bindings.push(likePattern, likePattern, likePattern, likePattern, likePattern);
      }
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const sql = `
      SELECT id, video_id, title, clean_title, player_name, futea_code, match_label, matchday,
             tournament_name, category, thumbnail_url, video_url, is_short, published_at
      FROM youtube_videos
      ${whereSql}
      ORDER BY published_at DESC, id DESC
      LIMIT ?
    `;

    const { results: videoRows } = await env.DB.prepare(sql).bind(...bindings, limit + 1).all();
    const rows = Array.isArray(videoRows) ? videoRows : [];
    const hasMore = rows.length > limit;
    const videos = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore && videos.length > 0 ? videos[videos.length - 1].id : null;

    return Response.json(
      {
        success: true,
        data: {
          sourcesCount,
          latestMatchday,
          latestTournament,
          latestGoals,
          videos,
          tournaments,
          matchdays,
          nextCursor,
          hasMore
        }
      },
      { status: 200, headers: responseHeaders }
    );
  } catch (err) {
    return Response.json(
      { success: false, error: 'Error interno al consultar los goles y videos de YouTube.' },
      { status: 500, headers: corsHeaders }
    );
  }
}
