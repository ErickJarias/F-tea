/* ==========================================================================
   FÚTEA STORE — API ADMINISTRATIVA PROTEGIDA DE PEDIDOS / PREVENTAS
   Cumple SKILL 4: sentencias preparadas .bind(), Response.json(), try/catch
   ========================================================================== */

import { PREORDER_STATUSES, safeParseJson } from '../../_shared/store-catalog.js';

const VALID_PAYMENT_STATUSES = ['PENDING_CONFIRMATION', 'CONFIRMED', 'REFUNDED'];

export async function onRequestGet(context) {
  const { env } = context;
  try {
    if (!env.DB) return Response.json({ success: false, error: 'D1 no configurada.' }, { status: 500 });

    const { results } = await env.DB.prepare(`
      SELECT * FROM store_orders
      ORDER BY created_at DESC, id DESC
      LIMIT 100
    `).all();

    const orders = (results || []).map(o => ({
      ...o,
      subtotal: Number(o.subtotal || 0),
      shipping_cost: o.shipping_cost !== null ? Number(o.shipping_cost) : null,
      total: Number(o.total || 0),
      items: safeParseJson(o.items_json, []),
      status_meta: PREORDER_STATUSES[o.status] || PREORDER_STATUSES.PREORDER_OPEN
    }));

    return Response.json({ success: true, data: { orders, statuses: PREORDER_STATUSES } }, { status: 200 });
  } catch (err) {
    return Response.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function onRequestPut(context) {
  const { request, env } = context;
  try {
    if (!env.DB) return Response.json({ success: false, error: 'D1 no configurada.' }, { status: 500 });

    const body = await request.json();
    const id = Number.parseInt(body.id, 10);
    const status = String(body.status || '').trim().toUpperCase();
    const paymentStatus = String(body.payment_status || 'PENDING_CONFIRMATION').trim().toUpperCase();

    if (Number.isNaN(id)) {
      return Response.json({ success: false, error: 'ID de pedido inválido.' }, { status: 400 });
    }
    if (!PREORDER_STATUSES[status]) {
      return Response.json({ success: false, error: 'Estado de pedido inválido.' }, { status: 400 });
    }
    if (!VALID_PAYMENT_STATUSES.includes(paymentStatus)) {
      return Response.json({ success: false, error: 'Estado de pago inválido.' }, { status: 400 });
    }

    await env.DB.prepare(`
      UPDATE store_orders
      SET status = ?, payment_status = ?, admin_notes = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(
      status,
      paymentStatus,
      String(body.admin_notes || '').trim(),
      id
    ).run();

    return Response.json({ success: true, message: 'Pedido actualizado correctamente.' }, { status: 200 });
  } catch (err) {
    return Response.json({ success: false, error: err.message }, { status: 500 });
  }
}
