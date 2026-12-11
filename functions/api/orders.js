/* ==========================================================================
   FÚTEA STORE — API DE PEDIDOS Y CONSULTA DE ESTADO PREORDER (CLOUDFLARE D1)
   Cumple SKILL 4: sentencias preparadas .bind(), Response.json(), try/catch.
   Nunca simula pagos: registra reservas reales en estado PENDING_CONFIRMATION.
   ========================================================================== */

import { PREORDER_STATUSES, ORDER_TIMELINE, safeParseJson } from '../_shared/store-catalog.js';

function generateOrderCode() {
  const year = new Date().getFullYear();
  const bytes = new Uint8Array(3);
  crypto.getRandomValues(bytes);
  const num = ((bytes[0] << 16) | (bytes[1] << 8) | bytes[2]) % 90000 + 10000;
  return `FT-${year}-${num}`;
}

export async function onRequestGet(context) {
  const { request, env } = context;

  try {
    const url = new URL(request.url);
    const code = (url.searchParams.get('code') || '').trim().toUpperCase();

    if (!code || !/^FT-\d{4}-\d{4,6}$/.test(code)) {
      return Response.json(
        { success: false, error: 'Código de pedido inválido. Ejemplo: FT-2026-12345.' },
        { status: 400 }
      );
    }

    if (!env.DB) {
      return Response.json({ success: false, error: 'Base de datos D1 no disponible.' }, { status: 500 });
    }

    const order = await env.DB.prepare(`
      SELECT order_code, customer_name, customer_city, status, payment_status,
             payment_provider, subtotal, shipping_cost, total, currency, items_json,
             created_at, updated_at
      FROM store_orders
      WHERE order_code = ?
      LIMIT 1
    `).bind(code).first();

    if (!order) {
      return Response.json(
        { success: false, error: 'No encontramos un pedido registrado con ese código.' },
        { status: 404 }
      );
    }

    // Enmascarar parcialmente nombre para privacidad pública en consulta por código
    const firstName = String(order.customer_name || '').trim().split(/\s+/)[0] || 'Cliente';

    return Response.json(
      {
        success: true,
        data: {
          order: {
            order_code: order.order_code,
            customer_first_name: firstName,
            customer_city: order.customer_city,
            status: order.status,
            status_meta: PREORDER_STATUSES[order.status] || PREORDER_STATUSES.PREORDER_OPEN,
            payment_status: order.payment_status,
            payment_provider: order.payment_provider || null,
            subtotal: Number(order.subtotal || 0),
            shipping_cost: order.shipping_cost !== null ? Number(order.shipping_cost) : null,
            total: Number(order.total || 0),
            currency: order.currency || 'COP',
            items: safeParseJson(order.items_json, []),
            created_at: order.created_at,
            updated_at: order.updated_at
          },
          timeline: ORDER_TIMELINE.map(codeKey => PREORDER_STATUSES[codeKey])
        }
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, max-age=0',
          'X-Robots-Tag': 'noindex, nofollow, noarchive'
        }
      }
    );
  } catch (err) {
    return Response.json(
      { success: false, error: 'Error consultando el estado del pedido.', details: err.message },
      { status: 500 }
    );
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    if (!env.DB) {
      return Response.json({ success: false, error: 'Base de datos D1 no disponible.' }, { status: 500 });
    }

    const body = await request.json();
    const customerName = String(body.customer_name || '').trim();
    const customerEmail = String(body.customer_email || '').trim().toLowerCase();
    const customerPhone = String(body.customer_phone || '').trim();
    const customerCity = String(body.customer_city || '').trim();
    const customerAddress = String(body.customer_address || '').trim();
    const customerNotes = String(body.customer_notes || '').trim();
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (customerName.length < 3) {
      return Response.json({ success: false, error: 'Ingresa tu nombre completo.' }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return Response.json({ success: false, error: 'Ingresa un correo electrónico válido.' }, { status: 400 });
    }
    if (customerPhone.length < 7) {
      return Response.json({ success: false, error: 'Ingresa un número de teléfono o WhatsApp válido.' }, { status: 400 });
    }
    if (customerCity.length < 2) {
      return Response.json({ success: false, error: 'Indica tu ciudad de entrega.' }, { status: 400 });
    }
    if (rawItems.length === 0 || rawItems.length > 25) {
      return Response.json({ success: false, error: 'El carrito está vacío o excede el límite de ítems.' }, { status: 400 });
    }

    // Validar cada ítem contra D1 para evitar manipulación de precios o productos no habilitados
    const verifiedItems = [];
    let subtotal = 0;

    for (const item of rawItems) {
      const slug = String(item.slug || '').trim().toLowerCase();
      const sku = String(item.sku || '').trim();
      const qty = Math.max(1, Math.min(20, Number.parseInt(item.quantity, 10) || 1));

      const product = await env.DB.prepare(`
        SELECT id, slug, name, price, currency, commercial_status, estimated_delivery, preorder_close_at
        FROM store_products
        WHERE slug = ?
        LIMIT 1
      `).bind(slug).first();

      if (!product) {
        return Response.json({ success: false, error: `El producto "${slug}" no existe.` }, { status: 400 });
      }

      const statusInfo = PREORDER_STATUSES[product.commercial_status];
      if (!statusInfo || !statusInfo.canOrder) {
        return Response.json(
          {
            success: false,
            error: `"${product.name}" aún no tiene preventa ni venta abierta (${statusInfo?.label || product.commercial_status}).`
          },
          { status: 400 }
        );
      }

      const variant = await env.DB.prepare(`
        SELECT id, sku, color_name, color_hex, size, price_override, is_available
        FROM store_variants
        WHERE product_id = ? AND sku = ?
        LIMIT 1
      `).bind(product.id, sku).first();

      if (!variant || !variant.is_available) {
        return Response.json(
          { success: false, error: `La variante "${sku}" de "${product.name}" no está disponible.` },
          { status: 400 }
        );
      }

      const unitPrice = variant.price_override !== null && variant.price_override !== undefined
        ? Number(variant.price_override)
        : (product.price !== null && product.price !== undefined ? Number(product.price) : 0);

      if (unitPrice <= 0) {
        return Response.json(
          { success: false, error: `"${product.name}" aún no tiene precio oficial confirmado.` },
          { status: 400 }
        );
      }

      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;

      verifiedItems.push({
        product_id: product.id,
        slug: product.slug,
        name: product.name,
        variant_id: variant.id,
        sku: variant.sku,
        color_name: variant.color_name,
        size: variant.size,
        quantity: qty,
        unit_price: unitPrice,
        line_total: lineTotal,
        commercial_status: product.commercial_status,
        estimated_delivery: product.estimated_delivery || null
      });
    }

    // Leer costo de envío configurado (si existe en site_config)
    const shippingRow = await env.DB.prepare(`
      SELECT value FROM site_config WHERE key = 'store_shipping_cost' LIMIT 1
    `).first();
    const shippingCost = shippingRow && !Number.isNaN(Number(shippingRow.value))
      ? Number(shippingRow.value)
      : null;

    const total = subtotal + (shippingCost || 0);
    const orderCode = generateOrderCode();
    const initialStatus = verifiedItems.some(i => i.commercial_status === 'PREORDER_OPEN')
      ? 'PREORDER_OPEN'
      : 'READY_TO_SHIP';

    await env.DB.prepare(`
      INSERT INTO store_orders (
        order_code, customer_name, customer_email, customer_phone,
        customer_city, customer_address, customer_notes,
        status, payment_status, payment_provider,
        subtotal, shipping_cost, total, currency, items_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING_CONFIRMATION', NULL, ?, ?, ?, 'COP', ?)
    `).bind(
      orderCode,
      customerName,
      customerEmail,
      customerPhone,
      customerCity,
      customerAddress,
      customerNotes,
      initialStatus,
      subtotal,
      shippingCost,
      total,
      JSON.stringify(verifiedItems)
    ).run();

    return Response.json(
      {
        success: true,
        data: {
          order_code: orderCode,
          status: initialStatus,
          payment_status: 'PENDING_CONFIRMATION',
          subtotal,
          shipping_cost: shippingCost,
          total,
          currency: 'COP',
          items: verifiedItems,
          tracking_url: `/store/pedido/${orderCode}`
        }
      },
      {
        status: 201,
        headers: {
          'Cache-Control': 'no-store, max-age=0',
          'X-Robots-Tag': 'noindex, nofollow, noarchive'
        }
      }
    );
  } catch (err) {
    return Response.json(
      { success: false, error: 'No fue posible registrar el pedido.', details: err.message },
      { status: 500 }
    );
  }
}
