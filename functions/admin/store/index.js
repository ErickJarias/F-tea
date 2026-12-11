/* ==========================================================================
   FÚTEA STORE — API ADMINISTRATIVA PROTEGIDA (PRODUCTOS, VARIANTES Y PREVENTAS)
   Cumple SKILL 4: sentencias preparadas .bind(), Response.json(), try/catch
   ========================================================================== */

import { STORE_COLLECTIONS, PREORDER_STATUSES, normalizeProductRow } from '../../_shared/store-catalog.js';

export async function onRequestGet(context) {
  const { env } = context;
  try {
    if (!env.DB) return Response.json({ success: false, error: 'D1 no configurada.' }, { status: 500 });

    const { results: productRows } = await env.DB.prepare(`
      SELECT * FROM store_products ORDER BY sort_order ASC, id ASC
    `).all();

    const { results: variantRows } = await env.DB.prepare(`
      SELECT * FROM store_variants ORDER BY product_id ASC, sort_order ASC, id ASC
    `).all();

    const byProd = new Map();
    for (const v of variantRows || []) {
      if (!byProd.has(v.product_id)) byProd.set(v.product_id, []);
      byProd.get(v.product_id).push(v);
    }

    const products = (productRows || []).map(r => normalizeProductRow(r, byProd.get(r.id) || []));

    return Response.json({
      success: true,
      data: {
        products,
        collections: STORE_COLLECTIONS,
        statuses: PREORDER_STATUSES
      }
    }, { status: 200 });
  } catch (err) {
    return Response.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function onRequestPut(context) {
  const { request, env } = context;
  try {
    if (!env.DB) return Response.json({ success: false, error: 'D1 no configurada.' }, { status: 500 });

    const body = await request.json();

    // Actualización rápida de variante individual
    if (body.action === 'update_variant') {
      const vid = Number.parseInt(body.variant_id, 10);
      if (Number.isNaN(vid)) {
        return Response.json({ success: false, error: 'variant_id inválido.' }, { status: 400 });
      }
      const priceOverride = body.price_override === '' || body.price_override === null || body.price_override === undefined
        ? null : Number(body.price_override);
      const stockQty = body.stock_qty === '' || body.stock_qty === null || body.stock_qty === undefined
        ? null : Number.parseInt(body.stock_qty, 10);

      await env.DB.prepare(`
        UPDATE store_variants
        SET sku = ?, color_name = ?, color_hex = ?, size = ?, price_override = ?, stock_qty = ?, is_available = ?
        WHERE id = ?
      `).bind(
        String(body.sku || '').trim(),
        String(body.color_name || 'FÚTEA Black').trim(),
        String(body.color_hex || '#050505').trim(),
        String(body.size || 'Única').trim(),
        priceOverride,
        stockQty,
        body.is_available ? 1 : 0,
        vid
      ).run();

      return Response.json({ success: true, message: 'Variante actualizada correctamente.' }, { status: 200 });
    }

    // Actualización de ficha completa de producto FÚTEA Store
    const id = Number.parseInt(body.id, 10);
    if (Number.isNaN(id)) {
      return Response.json({ success: false, error: 'ID de producto inválido.' }, { status: 400 });
    }

    const status = String(body.commercial_status || 'COMING_SOON').trim().toUpperCase();
    if (!PREORDER_STATUSES[status]) {
      return Response.json({ success: false, error: `Estado comercial inválido: ${status}` }, { status: 400 });
    }

    const collection = String(body.collection || 'performance').trim().toLowerCase();
    if (!STORE_COLLECTIONS[collection]) {
      return Response.json({ success: false, error: `Colección inválida: ${collection}` }, { status: 400 });
    }

    const price = body.price === '' || body.price === null || body.price === undefined
      ? null : Number(body.price);

    const mediaSlots = body.media_slots && typeof body.media_slots === 'object'
      ? JSON.stringify(body.media_slots)
      : (typeof body.media_slots_json === 'string' ? body.media_slots_json : null);

    await env.DB.prepare(`
      UPDATE store_products
      SET name = ?, collection = ?, short_description = ?, description = ?,
          price = ?, commercial_status = ?, badge_label = ?,
          preorder_open_at = ?, preorder_close_at = ?, estimated_delivery = ?,
          min_order_qty = ?, payment_terms = ?, purchase_terms = ?,
          materials = ?, care_instructions = ?,
          media_slots_json = COALESCE(?, media_slots_json),
          is_featured = ?, is_new_collection = ?,
          seo_title = ?, seo_description = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(
      String(body.name || '').trim(),
      collection,
      String(body.short_description || '').trim(),
      String(body.description || '').trim(),
      price,
      status,
      body.badge_label ? String(body.badge_label).trim() : null,
      body.preorder_open_at ? String(body.preorder_open_at).trim() : null,
      body.preorder_close_at ? String(body.preorder_close_at).trim() : null,
      body.estimated_delivery ? String(body.estimated_delivery).trim() : null,
      Math.max(1, Number.parseInt(body.min_order_qty, 10) || 1),
      String(body.payment_terms || '').trim(),
      String(body.purchase_terms || '').trim(),
      String(body.materials || '').trim(),
      String(body.care_instructions || '').trim(),
      mediaSlots,
      body.is_featured ? 1 : 0,
      body.is_new_collection ? 1 : 0,
      String(body.seo_title || '').trim(),
      String(body.seo_description || '').trim(),
      id
    ).run();

    return Response.json({ success: true, message: 'Producto de FÚTEA Store actualizado.' }, { status: 200 });
  } catch (err) {
    return Response.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    if (!env.DB) return Response.json({ success: false, error: 'D1 no configurada.' }, { status: 500 });
    const body = await request.json();

    // Crear nueva variante para un producto existente
    if (body.action === 'create_variant') {
      const productId = Number.parseInt(body.product_id, 10);
      const sku = String(body.sku || '').trim().toUpperCase();
      if (Number.isNaN(productId) || !sku) {
        return Response.json({ success: false, error: 'product_id y sku son obligatorios.' }, { status: 400 });
      }
      await env.DB.prepare(`
        INSERT INTO store_variants (product_id, sku, color_name, color_hex, size, price_override, stock_qty, is_available)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1)
      `).bind(
        productId,
        sku,
        String(body.color_name || 'FÚTEA Black').trim(),
        String(body.color_hex || '#050505').trim(),
        String(body.size || 'Única').trim(),
        body.price_override !== '' && body.price_override !== null && body.price_override !== undefined ? Number(body.price_override) : null,
        body.stock_qty !== '' && body.stock_qty !== null && body.stock_qty !== undefined ? Number.parseInt(body.stock_qty, 10) : null
      ).run();

      return Response.json({ success: true, message: 'Variante agregada correctamente.' }, { status: 201 });
    }

    return Response.json({ success: false, error: 'Acción no soportada.' }, { status: 400 });
  } catch (err) {
    return Response.json({ success: false, error: err.message }, { status: 500 });
  }
}
