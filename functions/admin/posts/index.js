export async function onRequest(context) {
  const { request, env } = context;
  const method = request.method;

  if (!env.DB) {
    return new Response(JSON.stringify({ error: 'Base de datos no disponible' }), { status: 500 });
  }

  // GET: Listar publicaciones
  if (method === 'GET') {
    const { results } = await env.DB.prepare('SELECT * FROM posts ORDER BY published_at DESC').all();
    return new Response(JSON.stringify({ success: true, posts: results || [] }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // POST: Crear publicación
  if (method === 'POST') {
    const data = await request.json();
    const slug = data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') + '-' + Date.now().toString().slice(-4);
    await env.DB.prepare(`
      INSERT INTO posts (slug, title, excerpt, content, category, is_published, cover_image)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).bind(
      slug,
      data.title,
      data.excerpt || '',
      data.content || '',
      data.category || 'novedad',
      data.is_published ? 1 : 0,
      data.cover_image || '/assets/brand/news-cover-1.svg'
    ).run();

    return new Response(JSON.stringify({ success: true, message: 'Publicación creada' }), { status: 201 });
  }

  // DELETE
  if (method === 'DELETE') {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    if (!id) return new Response(JSON.stringify({ error: 'ID requerido' }), { status: 400 });

    await env.DB.prepare('DELETE FROM posts WHERE id = ?').bind(id).run();
    return new Response(JSON.stringify({ success: true, message: 'Publicación eliminada' }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  return new Response('Método no permitido', { status: 405 });
}
