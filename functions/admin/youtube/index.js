/* ==========================================================================
   FÚTEA — ADMIN API PARA FUENTES Y SINCRONIZACIÓN DE PLAYLISTS DE YOUTUBE
   Protegida automáticamente por functions/admin/_middleware.js
   Cumple SKILL 4 (cloudflare-d1-api)
   ========================================================================== */

import { resolveYouTubeSource, syncSourceToD1, syncStaleSources } from '../../_shared/youtube-sync.js';

export async function onRequestGet(context) {
  const { env } = context;
  try {
    if (!env.DB) {
      return Response.json({ success: false, error: 'Base de datos D1 no disponible.' }, { status: 500 });
    }

    const { results: sources } = await env.DB.prepare(`
      SELECT s.id, s.name, s.source_type, s.source_url, s.youtube_id,
             s.tournament_name, s.category, s.is_active, s.last_synced_at, s.created_at,
             (SELECT COUNT(*) FROM youtube_videos v WHERE v.source_id = s.id) AS video_count
      FROM youtube_sources s
      ORDER BY s.id DESC
    `).all();

    const statsRow = await env.DB.prepare(`
      SELECT
        COUNT(*) AS total_videos,
        SUM(CASE WHEN category = 'gol' THEN 1 ELSE 0 END) AS total_goals
      FROM youtube_videos
    `).first();

    return Response.json(
      {
        success: true,
        data: {
          sources: Array.isArray(sources) ? sources : [],
          totalVideos: Number(statsRow?.total_videos || 0),
          totalGoals: Number(statsRow?.total_goals || 0)
        }
      },
      { status: 200 }
    );
  } catch (err) {
    return Response.json(
      { success: false, error: 'Error al consultar las fuentes de YouTube.' },
      { status: 500 }
    );
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    if (!env.DB) {
      return Response.json({ success: false, error: 'Base de datos D1 no disponible.' }, { status: 500 });
    }

    const body = await request.json();

    // Acción 1: Forzar sincronización inmediata de todas las listas activas
    if (body.action === 'sync') {
      const syncResult = await syncStaleSources(env.DB, { force: true });
      return Response.json(
        { success: true, data: syncResult, message: 'Sincronización completada.' },
        { status: 200 }
      );
    }

    // Acción 2: Registrar una nueva Playlist o Canal de YouTube
    const name = String(body.name || '').trim();
    const rawUrl = String(body.source_url || '').trim();
    const tournamentName = String(body.tournament_name || 'Torneo FÚTEA').trim() || 'Torneo FÚTEA';
    const category = ['gol', 'partido', 'academy'].includes(body.category) ? body.category : 'gol';

    if (!name || !rawUrl) {
      return Response.json(
        { success: false, error: 'El nombre y el enlace de YouTube son obligatorios.' },
        { status: 400 }
      );
    }

    let resolved;
    try {
      resolved = await resolveYouTubeSource(rawUrl);
    } catch (resolveErr) {
      return Response.json(
        { success: false, error: resolveErr.message },
        { status: 400 }
      );
    }

    const insertRes = await env.DB.prepare(`
      INSERT INTO youtube_sources (name, source_type, source_url, youtube_id, tournament_name, category, is_active)
      VALUES (?, ?, ?, ?, ?, ?, 1)
      ON CONFLICT(youtube_id) DO UPDATE SET
        name = excluded.name,
        source_url = excluded.source_url,
        tournament_name = excluded.tournament_name,
        category = excluded.category,
        is_active = 1
    `).bind(
      name,
      resolved.source_type,
      resolved.source_url,
      resolved.youtube_id,
      tournamentName,
      category
    ).run();

    const savedSource = await env.DB.prepare(
      'SELECT * FROM youtube_sources WHERE youtube_id = ?'
    ).bind(resolved.youtube_id).first();

    // Sincronización inmediata al crear la playlist para que los goles salgan al instante
    let syncSummary = null;
    if (savedSource) {
      try {
        syncSummary = await syncSourceToD1(env.DB, savedSource);
      } catch (syncErr) {
        syncSummary = { syncedCount: 0, warning: syncErr.message };
      }
    }

    return Response.json(
      {
        success: true,
        data: {
          source: savedSource,
          sync: syncSummary,
          meta: insertRes.meta
        }
      },
      { status: 201 }
    );
  } catch (err) {
    return Response.json(
      { success: false, error: 'Error al guardar la fuente de YouTube.' },
      { status: 500 }
    );
  }
}

export async function onRequestPatch(context) {
  const { request, env } = context;
  try {
    if (!env.DB) {
      return Response.json({ success: false, error: 'Base de datos D1 no disponible.' }, { status: 500 });
    }

    const body = await request.json();
    const id = Number.parseInt(body.id, 10);
    if (Number.isNaN(id) || id <= 0) {
      return Response.json({ success: false, error: 'ID inválido.' }, { status: 400 });
    }

    const isActive = body.is_active ? 1 : 0;
    await env.DB.prepare(
      'UPDATE youtube_sources SET is_active = ? WHERE id = ?'
    ).bind(isActive, id).run();

    return Response.json({ success: true, data: { id, is_active: isActive } }, { status: 200 });
  } catch (err) {
    return Response.json({ success: false, error: 'Error al actualizar el estado.' }, { status: 500 });
  }
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  try {
    if (!env.DB) {
      return Response.json({ success: false, error: 'Base de datos D1 no disponible.' }, { status: 500 });
    }

    const url = new URL(request.url);
    const id = Number.parseInt(url.searchParams.get('id'), 10);
    const purgeVideos = url.searchParams.get('purgeVideos') === '1';

    if (Number.isNaN(id) || id <= 0) {
      return Response.json({ success: false, error: 'ID inválido para eliminar.' }, { status: 400 });
    }

    if (purgeVideos) {
      await env.DB.prepare('DELETE FROM youtube_videos WHERE source_id = ?').bind(id).run();
    }

    await env.DB.prepare('DELETE FROM youtube_sources WHERE id = ?').bind(id).run();

    return Response.json({ success: true, data: { deletedId: id } }, { status: 200 });
  } catch (err) {
    return Response.json({ success: false, error: 'Error al eliminar la fuente de YouTube.' }, { status: 500 });
  }
}
