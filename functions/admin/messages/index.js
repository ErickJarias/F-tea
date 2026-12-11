export async function onRequest(context) {
  const { request, env } = context;
  const method = request.method;

  if (!env.DB) {
    return new Response(JSON.stringify({ error: 'Base de datos no disponible' }), { status: 500 });
  }

  // GET: Listar mensajes de contacto
  if (method === 'GET') {
    const { results } = await env.DB.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC').all();
    return new Response(JSON.stringify({ success: true, messages: results || [] }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // PATCH: Cambiar estado (leído, respondido)
  if (method === 'PATCH') {
    const { id, status } = await request.json();
    await env.DB.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').bind(status, id).run();
    return new Response(JSON.stringify({ success: true, message: 'Estado actualizado' }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // DELETE
  if (method === 'DELETE') {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    await env.DB.prepare('DELETE FROM contact_messages WHERE id = ?').bind(id).run();
    return new Response(JSON.stringify({ success: true, message: 'Mensaje eliminado' }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  return new Response('Método no permitido', { status: 405 });
}
