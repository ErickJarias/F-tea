/* ==========================================================================
   FÚTEA STORE — API PÚBLICA DE CATÁLOGO, COLECCIONES Y FICHAS (CLOUDFLARE D1)
   Cumple SKILL 4: onRequestGet, sentencias preparadas .bind(), Response.json()
   ========================================================================== */

import { STORE_COLLECTIONS, PREORDER_STATUSES, normalizeProductRow } from '../_shared/store-catalog.js';

export async function onRequestGet(context) {
  const { request, env } = context;

  try {
    const url = new URL(request.url);
    const slug = (url.searchParams.get('slug') || '').trim().toLowerCase();
    const collection = (url.searchParams.get('collection') || '').trim().toLowerCase();
    const featured = url.searchParams.get('featured');

    const cacheHeaders = {
      'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600'
    };

    if (!env.DB) {
      return Response.json(
        { success: false, error: 'Base de datos D1 no configurada.' },
        { status: 500 }
      );
    }

    // 1. Consulta individual por slug (Ficha de producto + variantes + relacionados)
    if (slug) {
      const productRow = await env.DB.prepare(`
        SELECT * FROM store_products
        WHERE slug = ? AND commercial_status NOT IN ('DRAFT', 'CANCELLED')
        LIMIT 1
      `).bind(slug).first();

      if (!productRow) {
        return Response.json(
          { success: false, error: 'Producto no encontrado en FÚTEA Store.' },
          { status: 404 }
        );
      }

      const { results: variantRows } = await env.DB.prepare(`
        SELECT * FROM store_variants
        WHERE product_id = ?
        ORDER BY sort_order ASC, id ASC
      `).bind(productRow.id).all();

      const { results: relatedRows } = await env.DB.prepare(`
        SELECT * FROM store_products
        WHERE id != ? AND commercial_status NOT IN ('DRAFT', 'CANCELLED')
        ORDER BY CASE WHEN collection = ? THEN 0 ELSE 1 END, sort_order ASC, id ASC
        LIMIT 4
      `).bind(productRow.id, productRow.collection).all();

      const product = normalizeProductRow(productRow, variantRows || []);
      const related = (relatedRows || []).map(r => normalizeProductRow(r, []));

      return Response.json(
        {
          success: true,
          data: {
            product,
            related,
            collections: STORE_COLLECTIONS,
            statuses: PREORDER_STATUSES
          }
        },
        { status: 200, headers: cacheHeaders }
      );
    }

    // 2. Listado de catálogo (filtrado por colección o destacados)
    let productRows = [];
    if (collection && collection !== 'all' && STORE_COLLECTIONS[collection]) {
      const { results } = await env.DB.prepare(`
        SELECT * FROM store_products
        WHERE collection = ? AND commercial_status NOT IN ('DRAFT', 'CANCELLED')
        ORDER BY sort_order ASC, id ASC
      `).bind(collection).all();
      productRows = results || [];
    } else if (featured === '1') {
      const { results } = await env.DB.prepare(`
        SELECT * FROM store_products
        WHERE is_featured = 1 AND commercial_status NOT IN ('DRAFT', 'CANCELLED')
        ORDER BY sort_order ASC, id ASC
      `).all();
      productRows = results || [];
    } else {
      const { results } = await env.DB.prepare(`
        SELECT * FROM store_products
        WHERE commercial_status NOT IN ('DRAFT', 'CANCELLED')
        ORDER BY sort_order ASC, id ASC
      `).all();
      productRows = results || [];
    }

    const { results: allVariants } = await env.DB.prepare(`
      SELECT * FROM store_variants
      ORDER BY product_id ASC, sort_order ASC, id ASC
    `).all();

    const variantsByProduct = new Map();
    for (const v of allVariants || []) {
      if (!variantsByProduct.has(v.product_id)) variantsByProduct.set(v.product_id, []);
      variantsByProduct.get(v.product_id).push(v);
    }

    const products = productRows.map(r => normalizeProductRow(r, variantsByProduct.get(r.id) || []));

    return Response.json(
      {
        success: true,
        data: {
          products,
          collections: STORE_COLLECTIONS,
          statuses: PREORDER_STATUSES
        }
      },
      { status: 200, headers: cacheHeaders }
    );
  } catch (err) {
    return Response.json(
      { success: false, error: 'Error consultando el catálogo de FÚTEA Store.', details: err.message },
      { status: 500 }
    );
  }
}
