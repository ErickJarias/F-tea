export async function onRequest(context) {
  const { request, env } = context;
  const method = request.method;

  if (!env.DB) {
    return new Response(JSON.stringify({ error: 'Base de datos no disponible' }), { status: 500 });
  }

  // GET: Listar postulaciones
  if (method === 'GET') {
    const { results } = await env.DB.prepare('SELECT * FROM job_applications ORDER BY created_at DESC').all();
    return new Response(JSON.stringify({ success: true, applications: results || [] }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // PATCH: Cambiar estado
  if (method === 'PATCH') {
    const { id, status } = await request.json();
    await env.DB.prepare('UPDATE job_applications SET status = ? WHERE id = ?').bind(status, id).run();
    return new Response(JSON.stringify({ success: true, message: 'Estado actualizado' }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // DELETE
  if (method === 'DELETE') {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    await env.DB.prepare('DELETE FROM job_applications WHERE id = ?').bind(id).run();
    return new Response(JSON.stringify({ success: true, message: 'Postulación eliminada' }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  return new Response('Método no permitido', { status: 405 });
}
