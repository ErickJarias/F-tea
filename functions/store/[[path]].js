/* ==========================================================================
   FÚTEA STORE — ENRUTADOR EDGE PARA /store/* CON SEO DINÁMICO Y NOINDEX PRIVADO
   Sirve /store, /store/performance, /store/football, /store/lifestyle,
   /store/accessories, /store/collections, /store/producto/[slug],
   /store/carrito y /store/pedido/[id] inyectando metadatos verificados desde D1.
   ========================================================================== */

import { STORE_COLLECTIONS, PREORDER_STATUSES, normalizeProductRow } from '../_shared/store-catalog.js';

const BASE_ORIGIN = 'https://futea.pages.dev';

function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildMetaForRoute(pathname, productData = null) {
  const clean = pathname.replace(/\/+$/, '') || '/store';
  const parts = clean.split('/').filter(Boolean); // ['store', ...]
  const sub = (parts[1] || '').toLowerCase();
  const param = parts[2] || '';

  // 1. Rutas privadas / transaccionales: NOINDEX estricto (Sección 12)
  if (sub === 'carrito') {
    return {
      title: 'Bolsa y Reserva de Preventa — FÚTEA Store',
      description: 'Revisa tu bolsa de compras, ajusta variantes y registra tu pedido de preventa oficial en FÚTEA Store.',
      canonical: `${BASE_ORIGIN}/store/carrito`,
      robots: 'noindex, nofollow, noarchive',
      isPrivate: true,
      jsonLd: null
    };
  }

  if (sub === 'pedido') {
    return {
      title: param ? `Pedido ${param.toUpperCase()} — FÚTEA Store` : 'Consulta de Pedido — FÚTEA Store',
      description: 'Consulta el estado actualizado de tu reserva o pedido de preventa oficial en FÚTEA Store.',
      canonical: `${BASE_ORIGIN}/store/pedido/${encodeURIComponent(param)}`,
      robots: 'noindex, nofollow, noarchive',
      isPrivate: true,
      jsonLd: null
    };
  }

  // 2. Colecciones individuales (/store/performance, /store/football, /store/lifestyle, /store/accessories)
  if (STORE_COLLECTIONS[sub]) {
    const c = STORE_COLLECTIONS[sub];
    const url = `${BASE_ORIGIN}/store/${c.key}`;
    return {
      title: c.seoTitle,
      description: c.seoDescription,
      canonical: url,
      robots: 'index, follow, max-image-preview:large',
      isPrivate: false,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: `FÚTEA Store — ${c.name}`,
            url,
            description: c.seoDescription,
            inLanguage: 'es-CO'
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${BASE_ORIGIN}/` },
              { '@type': 'ListItem', position: 2, name: 'FÚTEA Store', item: `${BASE_ORIGIN}/store` },
              { '@type': 'ListItem', position: 3, name: c.name, item: url }
            ]
          }
        ]
      }
    };
  }

  // 3. Catálogo completo de colecciones (/store/collections)
  if (sub === 'collections') {
    const url = `${BASE_ORIGIN}/store/collections`;
    return {
      title: 'Colecciones Oficiales — FÚTEA Store (Sport × Everyday)',
      description: 'Explora las cuatro colecciones oficiales de FÚTEA Store: Performance, Football, Lifestyle y Accessories bajo modelo de preventa.',
      canonical: url,
      robots: 'index, follow, max-image-preview:large',
      isPrivate: false,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${BASE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'FÚTEA Store', item: `${BASE_ORIGIN}/store` },
          { '@type': 'ListItem', position: 3, name: 'Colecciones', item: url }
        ]
      }
    };
  }

  // 4. Ficha individual de producto (/store/producto/[slug])
  if (sub === 'producto' && productData) {
    const url = `${BASE_ORIGIN}/store/producto/${productData.slug}`;
    const colMeta = STORE_COLLECTIONS[productData.collection];
    const productNode = {
      '@type': 'Product',
      name: productData.name,
      sku: productData.sku_base,
      description: productData.seo_description || productData.description,
      category: colMeta ? colMeta.name : productData.collection,
      brand: { '@type': 'Brand', name: 'FÚTEA' },
      url
    };

    // Solo incluir Offer en JSON-LD si existe precio real verificado (Sección 12: nunca inventar precios)
    if (productData.price !== null && productData.price > 0) {
      let availability = 'https://schema.org/OutOfStock';
      if (productData.commercial_status === 'PREORDER_OPEN') {
        availability = 'https://schema.org/PreOrder';
      } else if (productData.commercial_status === 'READY_TO_SHIP') {
        availability = 'https://schema.org/InStock';
      }
      productNode.offers = {
        '@type': 'Offer',
        priceCurrency: productData.currency || 'COP',
        price: productData.price,
        availability,
        url
      };
    }

    return {
      title: productData.seo_title || `${productData.name} | FÚTEA Store`,
      description: productData.seo_description || productData.short_description,
      canonical: url,
      robots: 'index, follow, max-image-preview:large',
      isPrivate: false,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          productNode,
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${BASE_ORIGIN}/` },
              { '@type': 'ListItem', position: 2, name: 'FÚTEA Store', item: `${BASE_ORIGIN}/store` },
              ...(colMeta ? [{ '@type': 'ListItem', position: 3, name: colMeta.name, item: `${BASE_ORIGIN}/store/${colMeta.key}` }] : []),
              { '@type': 'ListItem', position: colMeta ? 4 : 3, name: productData.name, item: url }
            ]
          }
        ]
      }
    };
  }

  // 5. Portada principal (/store)
  return {
    title: 'FÚTEA Store — Sport × Everyday | Indumentaria y Preventas',
    description: 'Diseñada para el deporte. Hecha para acompañarte todos los días. Explora las colecciones Performance, Football, Lifestyle y Accessories en FÚTEA Store.',
    canonical: `${BASE_ORIGIN}/store`,
    robots: 'index, follow, max-image-preview:large',
    isPrivate: false,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          name: 'FÚTEA',
          url: `${BASE_ORIGIN}/`,
          logo: `${BASE_ORIGIN}/assets/brand/logo/primary/futea-primary-white.png`
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${BASE_ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: 'FÚTEA Store', item: `${BASE_ORIGIN}/store` }
          ]
        }
      ]
    }
  };
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const parts = url.pathname.replace(/\/+$/, '').split('/').filter(Boolean);
  const sub = (parts[1] || '').toLowerCase();
  const param = (parts[2] || '').trim().toLowerCase();

  // Permitir paso directo a archivos estáticos con extensión (si alguno se resolviera aquí)
  if (url.pathname.includes('.') && !url.pathname.endsWith('/index.html')) {
    return context.next();
  }

  // Consultar producto real en D1 si es ruta /store/producto/[slug]
  let productData = null;
  if (sub === 'producto' && param && env.DB) {
    try {
      const row = await env.DB.prepare(`
        SELECT * FROM store_products
        WHERE slug = ? AND commercial_status NOT IN ('DRAFT', 'CANCELLED')
        LIMIT 1
      `).bind(param).first();

      if (!row) {
        const notFoundRes = await env.ASSETS.fetch(new URL('/404.html', request.url));
        return new Response(notFoundRes.body, {
          status: 404,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store, max-age=0',
            'X-Robots-Tag': 'noindex, follow'
          }
        });
      }
      productData = normalizeProductRow(row, []);
    } catch {
      productData = null;
    }
  }

  // Validar rutas desconocidas bajo /store/* para devolver 404 limpio
  const validSubs = new Set(['', 'index.html', 'performance', 'football', 'lifestyle', 'accessories', 'collections', 'producto', 'carrito', 'pedido']);
  if (!validSubs.has(sub)) {
    const notFoundRes = await env.ASSETS.fetch(new URL('/404.html', request.url));
    return new Response(notFoundRes.body, {
      status: 404,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, max-age=0',
        'X-Robots-Tag': 'noindex, follow'
      }
    });
  }

  // Cargar plantilla compilada de /store/index.html
  const templateRes = await env.ASSETS.fetch(new URL('/store/index.html', request.url));
  let html = await templateRes.text();

  const meta = buildMetaForRoute(url.pathname, productData);
  html = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeAttr(meta.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/i, `<meta name="description" content="${escapeAttr(meta.description)}">`)
    .replace(/<meta name="robots" content="[^"]*">/i, `<meta name="robots" content="${escapeAttr(meta.robots)}">`)
    .replace(/<link rel="canonical" href="[^"]*">/i, `<link rel="canonical" href="${escapeAttr(meta.canonical)}">`)
    .replace(/<meta property="og:title" content="[^"]*">/i, `<meta property="og:title" content="${escapeAttr(meta.title)}">`)
    .replace(/<meta property="og:description" content="[^"]*">/i, `<meta property="og:description" content="${escapeAttr(meta.description)}">`)
    .replace(/<meta property="og:url" content="[^"]*">/i, `<meta property="og:url" content="${escapeAttr(meta.canonical)}">`);

  if (meta.jsonLd) {
    html = html.replace(
      /<script type="application\/ld\+json" id="store-jsonld">[\s\S]*?<\/script>/i,
      `<script type="application/ld+json" id="store-jsonld">${JSON.stringify(meta.jsonLd)}</script>`
    );
  } else {
    html = html.replace(/<script type="application\/ld\+json" id="store-jsonld">[\s\S]*?<\/script>/i, '');
  }

  const headers = new Headers({
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': meta.isPrivate
      ? 'no-store, no-cache, must-revalidate, max-age=0'
      : 'public, max-age=60, s-maxage=300, stale-while-revalidate=600'
  });

  if (meta.isPrivate) {
    headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  }

  return new Response(html, { status: 200, headers });
}
