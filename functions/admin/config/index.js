export async function onRequest(context) {
  const { request, env } = context;

  if (!env.DB) {
    return new Response(JSON.stringify({ error: 'Base de datos no disponible' }), { status: 500 });
  }

  if (request.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT * FROM site_config').all();
    const config = {};
    (results || []).forEach(row => { config[row.key] = row.value; });
    return new Response(JSON.stringify({ success: true, config }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  if (request.method === 'POST') {
    const data = await request.json();
    for (const [key, value] of Object.entries(data)) {
      await env.DB.prepare(`
        INSERT INTO site_config (key, value, updated_at) 
        VALUES (?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
      `).bind(key, value.toString()).run();
    }
    return new Response(JSON.stringify({ success: true, message: 'Configuración guardada' }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  return new Response('Método no permitido', { status: 405 });
}
