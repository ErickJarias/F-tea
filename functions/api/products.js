const DEFAULT_PRODUCTS = [
  {
    id: 1,
    slug: 'camiseta-futea-pro-sport-tech',
    name: 'Camiseta FÚTEA Pro Sport × Tech',
    description: 'Camiseta técnica de alto rendimiento confeccionada en tejido transpirable Dry-Tech con detalles aerodinámicos en Cyan y Verde Neón, y escudo oficial FÚTEA.',
    price: 95000,
    currency: 'COP',
    image_url: '/assets/products/jersey-pro-futea.webp',
    category: 'Indumentaria',
    is_featured: 1,
    is_available: 1
  },
  {
    id: 2,
    slug: 'hoodie-futea-tech-volt',
    name: 'Hoodie FÚTEA Tech Carbon & Volt',
    description: 'Buzo deportivo con capucha de corte moderno, forro interior térmico y acabados en Cyan y Verde Neón de alta durabilidad.',
    price: 145000,
    currency: 'COP',
    image_url: '/assets/products/hoodie-tech-futea.webp',
    category: 'Indumentaria',
    is_featured: 1,
    is_available: 1
  },
  {
    id: 3,
    slug: 'termo-futea-hydro-volt',
    name: 'Termo Deportivo FÚTEA Hydro Volt (750ml)',
    description: 'Termo de acero inoxidable de doble capa térmica de 750ml con anillo de agarre y grabado láser del logotipo FÚTEA.',
    price: 55000,
    currency: 'COP',
    image_url: '/assets/products/bottle-hydro-futea.webp',
    category: 'Accesorios',
    is_featured: 0,
    is_available: 1
  },
  {
    id: 4,
    slug: 'medias-grip-pro-futea',
    name: 'Medias Técnicas de Agarre FÚTEA Grip Pro',
    description: 'Medias de compresión con almohadillas hexagonales antideslizantes para máxima tracción y fijación en cancha.',
    price: 35000,
    currency: 'COP',
    image_url: '/assets/products/socks-grip-futea.webp',
    category: 'Accesorios',
    is_featured: 0,
    is_available: 1
  }
];

export async function onRequestGet(context) {
  const { request, env } = context;

  try {
    const url = new URL(request.url);
    const cursorParam = url.searchParams.get('cursor') ?? '0';
    const limitParam = url.searchParams.get('limit') ?? '12';
    const category = url.searchParams.get('category')?.trim() || null;

    const cursor = Number.parseInt(cursorParam, 10);
    const limit = Number.parseInt(limitParam, 10);

    if (Number.isNaN(cursor) || cursor < 0 || Number.isNaN(limit) || limit < 1 || limit > 50) {
      return Response.json(
        { success: false, error: 'Parámetros de paginación inválidos (cursor >= 0, 1 <= limit <= 50).' },
        { status: 400 }
      );
    }

    const cacheHeaders = {
      'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600'
    };

    if (env.DB) {
      let stmt;
      if (category && category !== 'all') {
        stmt = env.DB.prepare(`
          SELECT id, slug, name, description, price, currency, image_url, category, is_featured, is_available
          FROM products
          WHERE is_available = 1 AND id > ? AND category = ?
          ORDER BY id ASC
          LIMIT ?
        `).bind(cursor, category, limit + 1);
      } else {
        stmt = env.DB.prepare(`
          SELECT id, slug, name, description, price, currency, image_url, category, is_featured, is_available
          FROM products
          WHERE is_available = 1 AND id > ?
          ORDER BY id ASC
          LIMIT ?
        `).bind(cursor, limit + 1);
      }

      const { results } = await stmt.all();
      const rows = Array.isArray(results) ? results : [];
      const hasMore = rows.length > limit;
      const products = hasMore ? rows.slice(0, limit) : rows;
      const nextCursor = hasMore && products.length > 0 ? products[products.length - 1].id : null;

      return Response.json(
        {
          success: true,
          data: { products, nextCursor, hasMore },
          products
        },
        { status: 200, headers: cacheHeaders }
      );
    }

    // Fallback determinista cuando se ejecuta sin binding D1 local
    const filtered = DEFAULT_PRODUCTS.filter(
      (p) => p.id > cursor && (!category || category === 'all' || p.category === category)
    );
    const hasMore = filtered.length > limit;
    const products = hasMore ? filtered.slice(0, limit) : filtered;
    const nextCursor = hasMore && products.length > 0 ? products[products.length - 1].id : null;

    return Response.json(
      {
        success: true,
        data: { products, nextCursor, hasMore },
        products
      },
      { status: 200, headers: cacheHeaders }
    );
  } catch (err) {
    return Response.json(
      { success: false, error: 'Error interno al consultar el catálogo de productos.' },
      { status: 500 }
    );
  }
}
