const DEFAULT_POSTS = [
  {
    id: 1,
    slug: 'futea-tecnologia-aplicada-al-deporte',
    title: 'FÚTEA: Innovación y Tecnología Deportiva desde el Catatumbo hacia Colombia',
    excerpt: 'Nacemos en Tibú, Norte de Santander, con la firme convicción de que el talento deportivo regional merece las mismas herramientas tecnológicas de la élite global.',
    content: '<p>En el corazón del Catatumbo nace <strong>FÚTEA</strong>, una iniciativa que une pasión deportiva, ingeniería de software, análisis de datos y producción audiovisual para transformar el ecosistema deportivo colombiano.</p><p>Nuestra visión no tiene límites geográficos: construimos plataformas escalables que conectan torneos, clubes, academias y deportistas con la visibilidad y oportunidades que merecen.</p>',
    category: 'novedad',
    cover_image: '/assets/brand/news-cover-1.svg',
    published_at: new Date(Date.now() - 86400000).toISOString()
  },
  {
    id: 2,
    slug: 'el-ecosistema-futea-de-la-cancha-al-dato',
    title: 'El Ecosistema FÚTEA: Del Partido a la Oportunidad',
    excerpt: 'Cómo nuestra arquitectura de datos convierte cada minuto en cancha en métricas de rendimiento y visibilidad real para deportistas y academias.',
    content: '<p>El torneo genera los datos. El contenido genera visibilidad. La tecnología organiza todo. Y el jugador se convierte en el centro del ecosistema.</p><p>Conoce los pilares que impulsan nuestras iniciativas tecnológicas Fútea Score, Fútea Scout y Fútea Play.</p>',
    category: 'articulo',
    cover_image: '/assets/brand/news-cover-2.svg',
    published_at: new Date(Date.now() - 172800000).toISOString()
  },
  {
    id: 3,
    slug: 'cronica-final-torneo-m24',
    title: 'PARTIDAZO: Así se vivió la Gran Final del Torneo M24 con cobertura FÚTEA',
    excerpt: 'Revive la electrizante final del Torneo M24 transmitida por FÚTEA Lab. Emoción hasta el último segundo, jugadas electrizantes y la entrega de ambos quintetos en la disputa por el título.',
    content: '<p>Una final digna de campeonato. En una noche cargada de tensión deportiva y tribunas al límite, el Torneo M24 coronó a su campeón en un duelo electrizante registrado en su totalidad por las cámaras y producción de FÚTEA Lab.</p><p>Partido completo en streaming HD disponible en nuestro canal oficial @futealab.</p>',
    category: 'cronica',
    cover_image: 'https://img.youtube.com/vi/KKZSGJvQLnY/maxresdefault.jpg',
    published_at: new Date().toISOString()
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
          SELECT id, slug, title, excerpt, content, category, cover_image, published_at
          FROM posts
          WHERE is_published = 1 AND id > ? AND category = ?
          ORDER BY id ASC
          LIMIT ?
        `).bind(cursor, category, limit + 1);
      } else {
        stmt = env.DB.prepare(`
          SELECT id, slug, title, excerpt, content, category, cover_image, published_at
          FROM posts
          WHERE is_published = 1 AND id > ?
          ORDER BY id ASC
          LIMIT ?
        `).bind(cursor, limit + 1);
      }

      const { results } = await stmt.all();
      const rows = Array.isArray(results) ? results : [];
      const hasMore = rows.length > limit;
      const posts = hasMore ? rows.slice(0, limit) : rows;
      const nextCursor = hasMore && posts.length > 0 ? posts[posts.length - 1].id : null;

      return Response.json(
        {
          success: true,
          data: { posts, nextCursor, hasMore },
          posts
        },
        { status: 200, headers: cacheHeaders }
      );
    }

    const filtered = DEFAULT_POSTS.filter(
      (p) => p.id > cursor && (!category || category === 'all' || p.category === category)
    );
    const hasMore = filtered.length > limit;
    const posts = hasMore ? filtered.slice(0, limit) : filtered;
    const nextCursor = hasMore && posts.length > 0 ? posts[posts.length - 1].id : null;

    return Response.json(
      {
        success: true,
        data: { posts, nextCursor, hasMore },
        posts
      },
      { status: 200, headers: cacheHeaders }
    );
  } catch (err) {
    return Response.json(
      { success: false, error: 'Error interno al consultar las publicaciones.' },
      { status: 500 }
    );
  }
}
