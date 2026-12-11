export async function onRequest(context) {
  const { request, env } = context;
  const method = request.method;

  if (!env.DB) {
    return new Response(JSON.stringify({ error: 'Base de datos D1 no configurada' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // GET: Listar todos los productos
  if (method === 'GET') {
    const { results } = await env.DB.prepare('SELECT * FROM products ORDER BY created_at DESC').all();
    return new Response(JSON.stringify({ success: true, products: results || [] }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // POST: Crear nuevo producto
  if (method === 'POST') {
    const data = await request.json();
    const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') + '-' + Date.now().toString().slice(-4);
    await env.DB.prepare(`
      INSERT INTO products (slug, name, description, price, category, is_featured, is_available, image_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      slug,
      data.name,
      data.description || '',
      parseFloat(data.price) || 0,
      data.category || 'General',
      data.is_featured ? 1 : 0,
      data.is_available ? 1 : 0,
      data.image_url || '/assets/brand/product-jersey.svg'
    ).run();

    return new Response(JSON.stringify({ success: true, message: 'Producto creado exitosamente' }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // PUT: Actualizar producto existente
  if (method === 'PUT') {
    const data = await request.json();
    await env.DB.prepare(`
      UPDATE products 
      SET name = ?, description = ?, price = ?, category = ?, image_url = ?, is_featured = ?, is_available = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(
      data.name,
      data.description || '',
      parseFloat(data.price) || 0,
      data.category || 'General',
      data.image_url || '/assets/products/jersey-pro-futea.webp',
      data.is_featured ? 1 : 0,
      data.is_available ? 1 : 0,
      data.id
    ).run();

    return new Response(JSON.stringify({ success: true, message: 'Producto actualizado exitosamente' }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // DELETE: Eliminar producto
  if (method === 'DELETE') {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    if (!id) return new Response(JSON.stringify({ error: 'ID requerido' }), { status: 400 });

    await env.DB.prepare('DELETE FROM products WHERE id = ?').bind(id).run();
    return new Response(JSON.stringify({ success: true, message: 'Producto eliminado' }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  return new Response('Método no permitido', { status: 405 });
}
