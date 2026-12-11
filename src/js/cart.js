/* ==========================================================================
   FÚTEA — CARRITO DE CONVENIENCIA & CHECKOUT WHATSAPP
   (Sin pasarela compleja, finalización directa)
   ========================================================================== */

const CART_KEY = 'futea_cart_items';
let cart = [];

try {
  const saved = localStorage.getItem(CART_KEY);
  if (saved) cart = JSON.parse(saved);
} catch (e) {
  cart = [];
}

export function saveCart() {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch (e) {}
  updateCartUI();
}

export function addToCart(product) {
  const existing = cart.find(item => item.id === product.id);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      quantity: 1
    });
  }
  saveCart();
  
  // Animación de rebote táctil en icono del carrito
  const cartBtn = document.querySelector('.cart-btn');
  if (cartBtn) {
    cartBtn.classList.remove('bounce');
    void cartBtn.offsetWidth;
    cartBtn.classList.add('bounce');
    setTimeout(() => cartBtn.classList.remove('bounce'), 700);
  }

  if (window.showToast) {
    window.showToast(`"${product.name}" agregado a tu pedido`, 'success');
  }
  openCartDrawer();
}

export function removeFromCart(id) {
  cart = cart.filter(item => item.id !== id);
  saveCart();
}

export function updateQuantity(id, delta) {
  const item = cart.find(item => item.id === id);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) {
    removeFromCart(id);
  } else {
    saveCart();
  }
}

export function formatCOP(amount) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0
  }).format(amount);
}

export function getCartTotal() {
  return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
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
          <div style="display:inline-flex;align-items:center;justify-content:center;width:64px;height:64px;border-radius:50%;background:rgba(212,175,55,0.08);border:1px solid rgba(212,175,55,0.25);margin-bottom:1rem;color:var(--color-gold);">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-2z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
          </div>
          <p>Tu bolsa de compras está vacía.</p>
          <a href="/tienda/" class="btn btn-outline-gold btn-sm" style="margin-top:1.25rem;">Explorar Tienda</a>
        </div>
      `;
      if (cartDrawerTotal) cartDrawerTotal.textContent = formatCOP(0);
      if (cartCheckoutBtn) cartCheckoutBtn.style.display = 'none';
    } else {
      cartDrawerItems.innerHTML = cart.map(item => `
        <div style="display:flex;align-items:center;gap:1rem;padding:1rem 0;border-bottom:1px solid var(--interactive-secondary-bg);">
          <img src="${item.image}" alt="${item.name}" style="width:58px;height:58px;border-radius:var(--radius-sm);object-fit:cover;border:1px solid rgba(212,175,55,0.2);background:#12141C;">
          <div style="flex:1;">
            <div style="font-weight:700;font-size:0.95rem;color:var(--color-text-main);">${item.name}</div>
            <div style="color:var(--color-gold);font-weight:600;font-size:0.9rem;">${formatCOP(item.price)}</div>
            <div style="display:flex;align-items:center;gap:0.75rem;margin-top:0.4rem;">
              <button onclick="window.futeaCart.updateQuantity('${item.id}', -1)" style="width:24px;height:24px;border:1px solid var(--border-medium);border-radius:4px;display:flex;align-items:center;justify-content:center;color:var(--color-text-main);">-</button>
              <span style="font-weight:700;font-size:0.9rem;">${item.quantity}</span>
              <button onclick="window.futeaCart.updateQuantity('${item.id}', 1)" style="width:24px;height:24px;border:1px solid var(--border-medium);border-radius:4px;display:flex;align-items:center;justify-content:center;color:var(--color-text-main);">+</button>
            </div>
          </div>
          <button onclick="window.futeaCart.removeFromCart('${item.id}')" style="color:var(--color-text-dim);display:inline-flex;align-items:center;justify-content:center;padding:0.35rem;border:none;background:transparent;cursor:pointer;transition:color 0.2s;" onmouseover="this.style.color='#ff3366'" onmouseout="this.style.color='var(--color-text-dim)'" title="Eliminar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
        </div>
      `).join('');
      if (cartDrawerTotal) cartDrawerTotal.textContent = formatCOP(getCartTotal());
      if (cartCheckoutBtn) cartCheckoutBtn.style.display = 'flex';
    }
  }
}

export function openCartDrawer() {
  const drawer = document.getElementById('cart-drawer');
  if (drawer) drawer.classList.add('open');
}

export function closeCartDrawer() {
  const drawer = document.getElementById('cart-drawer');
  if (drawer) drawer.classList.remove('open');
}

export function checkoutViaWhatsApp(phone = '573244996830') {
  if (cart.length === 0) return;
  const itemsText = cart.map(item => `• ${item.quantity}x ${item.name} (${formatCOP(item.price * item.quantity)})`).join('%0A');
  const totalText = formatCOP(getCartTotal());
  const message = `¡Hola FÚTEA! Deseo realizar el siguiente pedido oficial de la Tienda:%0A%0A${itemsText}%0A%0A*Total Estimado:* ${totalText}%0A%0APor favor confírmenme disponibilidad y método de entrega en Tibú / Cúcuta / Colombia.`;
  window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
}

// Inicialización global
window.futeaCart = {
  addToCart,
  removeFromCart,
  updateQuantity,
  openCartDrawer,
  closeCartDrawer,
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
