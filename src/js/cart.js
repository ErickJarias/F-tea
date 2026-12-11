/* ==========================================================================
   FÚTEA STORE — CARRITO COMPARTIDO CON VARIANTES, SKUs Y CHECKOUT DE INVITADO
   ========================================================================== */

const CART_KEY = 'futea_cart_items';
let cart = [];

try {
  const saved = localStorage.getItem(CART_KEY);
  if (saved) cart = JSON.parse(saved);
} catch {
  cart = [];
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getCartItems() {
  return cart.slice();
}

export function clearCart() {
  cart = [];
  saveCart();
}

export function saveCart() {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {}
  updateCartUI();
  window.dispatchEvent(new CustomEvent('futea:cartchange', { detail: { items: getCartItems() } }));
}

export function addToCart(product) {
  const lineKey = String(product.sku || product.id);
  const existing = cart.find(item => String(item.sku || item.id) === lineKey);
  const qtyToAdd = Math.max(1, Number.parseInt(product.quantity, 10) || 1);

  if (existing) {
    existing.quantity += qtyToAdd;
  } else {
    cart.push({
      id: lineKey,
      productId: product.productId || product.id,
      slug: product.slug || '',
      sku: product.sku || String(product.id),
      name: product.name,
      color: product.color || '',
      size: product.size || '',
      price: Number(product.price) || 0,
      image: product.image || '/assets/brand/logo/logomark/futea-logomark-white.png',
      commercialStatus: product.commercialStatus || 'PREORDER_OPEN',
      estimatedDelivery: product.estimatedDelivery || '',
      quantity: qtyToAdd
    });
  }

  saveCart();

  const cartBtn = document.querySelector('.cart-btn');
  if (cartBtn) {
    cartBtn.classList.remove('bounce');
    void cartBtn.offsetWidth;
    cartBtn.classList.add('bounce');
    setTimeout(() => cartBtn.classList.remove('bounce'), 700);
  }

  if (window.showToast) {
    window.showToast(`"${product.name}" agregado a tu bolsa`, 'success');
  }
  openCartDrawer();
}

export function removeFromCart(lineKey) {
  cart = cart.filter(item => String(item.sku || item.id) !== String(lineKey));
  saveCart();
}

export function updateQuantity(lineKey, delta) {
  const item = cart.find(i => String(i.sku || i.id) === String(lineKey));
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) {
    removeFromCart(lineKey);
  } else {
    saveCart();
  }
}

export function updateVariant(oldKey, newVariant) {
  const idx = cart.findIndex(i => String(i.sku || i.id) === String(oldKey));
  if (idx === -1) return;
  const current = cart[idx];
  const newKey = String(newVariant.sku);
  if (newKey === String(oldKey)) return;

  const target = cart.find(i => String(i.sku || i.id) === newKey);
  if (target) {
    target.quantity += current.quantity;
    cart.splice(idx, 1);
  } else {
    current.id = newKey;
    current.sku = newVariant.sku;
    current.color = newVariant.color_name || current.color;
    current.size = newVariant.size || current.size;
    if (newVariant.price !== undefined && newVariant.price !== null) {
      current.price = Number(newVariant.price);
    }
  }
  saveCart();
}

export function formatCOP(amount) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0
  }).format(Number(amount) || 0);
}

export function getCartTotal() {
  return cart.reduce((sum, item) => sum + ((Number(item.price) || 0) * item.quantity), 0);
}

export function getCartCount() {
  return cart.reduce((sum, item) => sum + item.quantity, 0);
}

export function updateCartUI() {
  const countEls = document.querySelectorAll('.cart-count');
  const count = getCartCount();
  countEls.forEach(el => {
    el.textContent = count;
    el.style.display = count > 0 ? 'flex' : 'none';
  });

  const cartDrawerItems = document.getElementById('cart-drawer-items');
  const cartDrawerTotal = document.getElementById('cart-drawer-total');
  const cartCheckoutBtn = document.getElementById('cart-checkout-btn');

  if (cartDrawerItems) {
    if (cart.length === 0) {
      cartDrawerItems.innerHTML = `
        <div style="text-align:center;padding:3rem 1rem;color:var(--color-text-muted);">
          <div style="display:inline-flex;align-items:center;justify-content:center;width:64px;height:64px;border-radius:50%;background:var(--futea-gold-soft);border:1px solid var(--futea-gold-border);margin-bottom:1rem;color:var(--futea-gold);">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-2z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
          </div>
          <p>Tu bolsa de FÚTEA Store está vacía.</p>
          <a href="/store" class="btn btn-outline-gold btn-sm" style="margin-top:1.1rem;">Explorar Colecciones</a>
        </div>
      `;
      if (cartDrawerTotal) cartDrawerTotal.textContent = formatCOP(0);
      if (cartCheckoutBtn) cartCheckoutBtn.style.display = 'none';
    } else {
      cartDrawerItems.innerHTML = cart.map(item => {
        const key = escapeHtml(item.sku || item.id);
        const variantMeta = [item.color, item.size].filter(Boolean).join(' · ');
        return `
        <div style="display:flex;align-items:center;gap:0.9rem;padding:0.95rem 0;border-bottom:1px solid var(--border-subtle);">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" width="58" height="72" style="width:58px;height:72px;border-radius:var(--radius-xs);object-fit:cover;border:1px solid var(--border-subtle);background:var(--color-surface-2);">
          <div style="flex:1;min-width:0;">
            <div style="font-weight:700;font-size:0.92rem;color:var(--color-text-main);">${escapeHtml(item.name)}</div>
            ${variantMeta ? `<div style="font-size:0.76rem;color:var(--color-text-muted);">${escapeHtml(variantMeta)}</div>` : ''}
            <div class="numeric-compact" style="color:var(--futea-gold);font-weight:700;font-size:0.92rem;margin-top:0.15rem;">${formatCOP(item.price)}</div>
            <div style="display:flex;align-items:center;gap:0.65rem;margin-top:0.45rem;">
              <button type="button" onclick="window.futeaCart.updateQuantity('${key}', -1)" aria-label="Reducir cantidad" style="width:26px;height:26px;border:1px solid var(--border-medium);border-radius:4px;display:flex;align-items:center;justify-content:center;color:var(--color-text-main);background:transparent;cursor:pointer;">−</button>
              <span class="numeric-compact" style="font-weight:700;font-size:0.88rem;">${item.quantity}</span>
              <button type="button" onclick="window.futeaCart.updateQuantity('${key}', 1)" aria-label="Aumentar cantidad" style="width:26px;height:26px;border:1px solid var(--border-medium);border-radius:4px;display:flex;align-items:center;justify-content:center;color:var(--color-text-main);background:transparent;cursor:pointer;">+</button>
            </div>
          </div>
          <button type="button" onclick="window.futeaCart.removeFromCart('${key}')" style="color:var(--color-text-muted);display:inline-flex;align-items:center;justify-content:center;padding:0.35rem;border:none;background:transparent;cursor:pointer;" title="Eliminar" aria-label="Eliminar ${escapeHtml(item.name)}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      `;
      }).join('');
      if (cartDrawerTotal) cartDrawerTotal.textContent = formatCOP(getCartTotal());
      if (cartCheckoutBtn) cartCheckoutBtn.style.display = 'flex';
    }
  }
}

export function openCartDrawer() {
  const drawer = document.getElementById('cart-drawer');
  if (drawer) {
    drawer.classList.add('open');
  } else {
    window.location.href = '/store/carrito';
  }
}

export function closeCartDrawer() {
  const drawer = document.getElementById('cart-drawer');
  if (drawer) drawer.classList.remove('open');
}

export function goToStoreCheckout() {
  closeCartDrawer();
  window.location.href = '/store/carrito';
}

export function checkoutViaWhatsApp(phone = '573244996830', orderCode = '') {
  if (cart.length === 0 && !orderCode) return;
  const itemsText = cart
    .map(item => `• ${item.quantity}x ${item.name}${item.size ? ` (${item.color} / ${item.size})` : ''} [${item.sku}] — ${formatCOP(item.price * item.quantity)}`)
    .join('%0A');
  const totalText = formatCOP(getCartTotal());
  const prefix = orderCode ? `¡Hola FÚTEA Store! Registré el pedido *${orderCode}* y quiero confirmar pago y entrega.` : `¡Hola FÚTEA Store! Deseo coordinar el siguiente pedido:%0A%0A${itemsText}%0A%0A*Subtotal:* ${totalText}`;
  window.open(`https://wa.me/${phone}?text=${prefix}`, '_blank', 'noopener');
}

window.futeaCart = {
  getCartItems,
  clearCart,
  addToCart,
  removeFromCart,
  updateQuantity,
  updateVariant,
  formatCOP,
  getCartTotal,
  getCartCount,
  openCartDrawer,
  closeCartDrawer,
  goToStoreCheckout,
  checkoutViaWhatsApp
};

document.addEventListener('DOMContentLoaded', () => {
  updateCartUI();
  document.querySelectorAll('.cart-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openCartDrawer();
    });
  });
});
