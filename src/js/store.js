/* ==========================================================================
   FÚTEA STORE — MOTOR DE TIENDA HYBRID SPORTSWEAR (MODELO PREORDER)
   Rutas: /store, /store/performance, /store/football, /store/lifestyle,
          /store/accessories, /store/collections, /store/producto/[slug],
          /store/carrito, /store/pedido/[id]
   ========================================================================== */

import {
  getCartItems,
  addToCart,
  removeFromCart,
  updateQuantity,
  updateVariant,
  clearCart,
  formatCOP,
  getCartTotal
} from './cart.js';

const STORE_STATE = {
  products: [],
  collections: {},
  statuses: {},
  loaded: false,
  selectedGallerySlot: 'frontal',
  selectedColor: null,
  selectedSize: null
};

const POLICY_DOCS = {
  envios: {
    title: 'Envíos y Cobertura',
    html: `
      <p><strong>Cobertura:</strong> Despachamos a Tibú, Cúcuta, Norte de Santander y principales ciudades de Colombia mediante transportadora aliada o entrega coordinada.</p>
      <p><strong>Tiempos de despacho:</strong> En productos bajo modalidad <strong>Preorder</strong>, el despacho inicia únicamente al completarse la producción y el control de calidad del lote. Nunca mostramos fechas estimadas no verificadas.</p>
      <p><strong>Costo de envío:</strong> Cuando el costo no esté fijado de forma plana en la ficha, se confirma contigo antes de validar el pago final según tu ciudad de destino.</p>
    `
  },
  cambios: {
    title: 'Cambios y Devoluciones',
    html: `
      <p><strong>Cambios por talla:</strong> Sujetos a disponibilidad de stock de respaldo en bodega tras el cierre del lote de preventa. La prenda debe conservar etiquetas originales y estar sin uso.</p>
      <p><strong>Garantía de calidad:</strong> Cada unidad pasa por verificación en estado <em>Quality Control</em> antes de enviarse. Ante cualquier defecto de fabricación, FÚTEA gestiona reposición o devolución.</p>
      <p><strong>Contacto directo:</strong> Escríbenos con tu código de pedido (<code>FT-XXXX-XXXXX</code>) a través de <a href="/contacto/" style="color:var(--futea-gold);">Contacto</a> o WhatsApp oficial.</p>
    `
  },
  faq: {
    title: 'Preguntas Frecuentes — Modelo Preorder',
    html: `
      <p><strong>¿Por qué FÚTEA Store opera por preventa?</strong><br>Producir bajo demanda nos permite cuidar materiales, acabados y evitar sobreproducción.</p>
      <p><strong>¿Se cobra mi tarjeta al registrar un pedido?</strong><br>No. Mientras la pasarela en línea no esté habilitada, tu reserva queda registrada en base de datos en estado <em>Pendiente de confirmación</em> sin simular transacciones.</p>
      <p><strong>¿Cómo sé en qué etapa va mi pedido?</strong><br>Al confirmar recibes un código único consultable en cualquier momento en <code>/store/pedido/TU-CODIGO</code> con trazabilidad desde apertura de preventa hasta despacho.</p>
    `
  },
  politicas: {
    title: 'Políticas y Privacidad de Datos',
    html: `
      <p>Los datos registrados en tu pedido de invitado (nombre, correo, teléfono, ciudad y dirección) se utilizan exclusivamente para gestionar tu reserva, informarte el estado del lote de preventa y coordinar la entrega.</p>
      <p>Las rutas de bolsa (<code>/store/carrito</code>) y seguimiento individual (<code>/store/pedido/*</code>) están bloqueadas para buscadores (<code>noindex, nofollow</code>) para proteger la privacidad de los compradores.</p>
    `
  }
};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function setupDialogLightDismiss(dialog) {
  if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const inside =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!inside) dialog.close();
  });
}

// Región polite live para accesibilidad de errores de formulario (Modern Web Guidance)
const ariaAnnouncer = document.createElement('div');
ariaAnnouncer.setAttribute('aria-live', 'polite');
ariaAnnouncer.className = 'visually-hidden';
document.body.appendChild(ariaAnnouncer);

function bindAccessibleValidation(form) {
  if (!form) return;
  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const sync = (el, announce = false) => {
    if (!el.matches?.('input, select, textarea')) return;
    const invalid = CSS.supports('selector(:user-invalid)') ? el.matches(':user-invalid') : !el.validity.valid;
    el.classList.toggle('user-invalid-fallback', invalid);
    el.setAttribute('aria-invalid', invalid ? 'true' : 'false');
    linkError(el, invalid);
    if (invalid && announce && el.dataset.error) {
      const errNode = document.getElementById(el.dataset.error);
      if (errNode) {
        ariaAnnouncer.textContent = '';
        setTimeout(() => { ariaAnnouncer.textContent = errNode.textContent.trim(); }, 180);
      }
    }
  };

  form.querySelectorAll('input, select, textarea').forEach(el => el.setAttribute('aria-invalid', 'false'));
  form.addEventListener('blur', (e) => sync(e.target, true), true);
  form.addEventListener('input', (e) => {
    if (e.target.getAttribute('aria-invalid') === 'true') sync(e.target, false);
  });
  form.addEventListener('invalid', (e) => sync(e.target, false), true);
}

async function ensureCatalogLoaded() {
  if (STORE_STATE.loaded) return;
  const res = await fetch('/api/store');
  const payload = await res.json();
  if (payload?.success && payload.data) {
    STORE_STATE.products = payload.data.products || [];
    STORE_STATE.collections = payload.data.collections || {};
    STORE_STATE.statuses = payload.data.statuses || {};
    STORE_STATE.loaded = true;
  }
}

function navigateStore(path, push = true) {
  const clean = path.startsWith('/') ? path : `/store/${path}`;
  if (push && window.location.pathname !== clean) {
    window.history.pushState({}, '', clean);
  }
  const doRender = () => renderCurrentRoute();
  if (window.withViewTransition) {
    window.withViewTransition(doRender);
  } else {
    doRender();
  }
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function renderBadge(product) {
  const label = product.badge_label || product.status_meta?.badge;
  if (!label) {
    return `<span class="store-badge">${esc(product.status_meta?.label || product.commercial_status)}</span>`;
  }
  if (label === 'PREORDER') return `<span class="store-badge store-badge-gold">PREORDER</span>`;
  if (label === 'AVAILABLE') return `<span class="store-badge store-badge-available">AVAILABLE</span>`;
  return `<span class="store-badge">${esc(label)}</span>`;
}

function renderPrice(price) {
  if (price !== null && price !== undefined && Number(price) > 0) {
    return `<span class="store-price">${formatCOP(price)}</span>`;
  }
  return `<span class="store-price-pending">Precio por confirmar</span>`;
}

function renderProductCard(product) {
  const img = product.media_slots?.frontal || `/assets/store/placeholders/${product.slug}-01.svg`;
  const colName = product.collection_meta?.name || product.collection;
  const statusLabel = product.status_meta?.label || product.commercial_status;
  return `
    <a href="/store/producto/${esc(product.slug)}" class="store-product-card" data-store-link="/store/producto/${esc(product.slug)}">
      <div class="store-product-media">
        <img src="${esc(img)}" alt="${esc(product.name)} — ${esc(colName)}" width="800" height="1000" loading="lazy" decoding="async">
        <div class="store-product-badges">
          ${renderBadge(product)}
          ${product.media_slots?.is_placeholder ? '<span class="store-badge">CONCEPTO</span>' : ''}
        </div>
      </div>
      <div class="store-product-body">
        <div class="store-product-meta">
          <span>${esc(colName)}</span>
          <span>${esc(product.sku_base)}</span>
        </div>
        <h3 class="store-product-title">${esc(product.name)}</h3>
        <p style="font-size:0.84rem;color:var(--color-text-secondary);margin:0;line-height:1.5;">${esc(product.short_description)}</p>
        <div class="store-product-footer">
          ${renderPrice(product.price)}
          <span style="font-size:0.74rem;color:var(--futea-gold);font-weight:700;">${esc(statusLabel)} →</span>
        </div>
      </div>
    </a>
  `;
}

function highlightActiveSubnav(pathname) {
  const clean = pathname.replace(/\/+$/, '') || '/store';
  document.querySelectorAll('.store-subnav-link').forEach(a => {
    const target = (a.getAttribute('data-store-link') || '').replace(/\/+$/, '');
    const match = clean === target || (target === '/store/pedido' && clean.startsWith('/store/pedido'));
    a.classList.toggle('active', match);
  });
}

// ============================================================================
// VISTA 1: PORTADA PRINCIPAL /store (7 SECCIONES OFICIALES)
// ============================================================================
function renderStoreHome() {
  const featured = STORE_STATE.products.filter(p => p.is_featured);
  const newCol = STORE_STATE.products.filter(p => p.is_new_collection).slice(0, 4);
  const cols = Object.values(STORE_STATE.collections);

  return `
    <!-- SECCIÓN 01 — HERO EDITORIAL -->
    <section class="store-hero">
      <div class="store-hero-media">
        <img src="/assets/store/banners/hero-store-editorial.webp" alt="FÚTEA Store — Sport × Everyday colección editorial" width="1344" height="756" fetchpriority="high" decoding="async" class="store-hero-img">
        <div class="store-hero-scrim"></div>
      </div>
      <div class="container">
        <div class="store-hero-content">
          <nav class="breadcrumb-nav" aria-label="Ruta de navegación" style="justify-content:flex-start;margin-bottom:1rem;">
            <a href="/" style="color:var(--futea-silver);">Inicio</a>
            <span aria-hidden="true">/</span>
            <span aria-current="page" style="color:#FFFFFF;">FÚTEA Store</span>
          </nav>
          <div class="store-eyebrow">COLECCIÓN OFICIAL · HYBRID SPORTSWEAR</div>
          <h1 class="store-hero-title">FÚTEA STORE</h1>
          <div class="store-hero-slogan">SPORT × EVERYDAY</div>
          <p class="store-hero-desc">
            Diseñada para el deporte. Hecha para acompañarte todos los días. Primera colección oficial desarrollada bajo modelo transparente de preventa.
          </p>
          <div class="store-hero-actions">
            <a href="#coleccion-destacada" class="btn btn-gold btn-lg">EXPLORAR COLECCIÓN →</a>
            <a href="/store/collections" class="btn btn-outline btn-lg" data-store-link="/store/collections" style="color:#FFFFFF;border-color:rgba(255,255,255,0.28);">Ver 4 Colecciones</a>
          </div>
        </div>
      </div>
    </section>

    <!-- SECCIÓN 02 — NUEVA COLECCIÓN -->
    <section class="store-section" id="coleccion-destacada">
      <div class="container">
        <div class="store-section-head">
          <div>
            <div class="store-section-kicker">02 · DROP INAUGURAL</div>
            <h2 style="margin:0;">Nueva Colección</h2>
            <p style="margin:0.4rem 0 0;color:var(--color-text-secondary);max-width:580px;">
              Piezas diseñadas bajo el sistema visual oficial FÚTEA. Fotografías finales en fase de aprobación individual antes de apertura de lote.
            </p>
          </div>
          <a href="/store/collections" class="btn btn-outline-gold btn-sm" data-store-link="/store/collections">Ver los ${STORE_STATE.products.length} Productos →</a>
        </div>
        <div class="store-products-grid">
          ${(newCol.length ? newCol : STORE_STATE.products.slice(0, 4)).map(renderProductCard).join('')}
        </div>
      </div>
    </section>

    <!-- SECCIÓN 03 — CATEGORÍAS (4 COLECCIONES) -->
    <section class="store-section">
      <div class="container">
        <div class="store-section-head">
          <div>
            <div class="store-section-kicker">03 · ARQUITECTURA DE COLECCIÓN</div>
            <h2 style="margin:0;">Explora por Categoría</h2>
          </div>
        </div>
        <div class="store-categories-grid">
          ${cols.map(c => {
            const count = STORE_STATE.products.filter(p => p.collection === c.key).length;
            return `
              <a href="/store/${esc(c.key)}" class="store-cat-card" data-store-link="/store/${esc(c.key)}">
                <img src="${esc(c.banner)}" alt="Colección ${esc(c.name)} — FÚTEA Store" width="800" height="800" loading="lazy" decoding="async">
                <span class="store-cat-count">${count} ${count === 1 ? 'PIEZA' : 'PIEZAS'}</span>
              </a>
            `;
          }).join('')}
        </div>
      </div>
    </section>

    <!-- SECCIÓN 04 — PRODUCTOS DESTACADOS Y CATÁLOGO FILTRABLE -->
    <section class="store-section">
      <div class="container">
        <div class="store-section-head">
          <div>
            <div class="store-section-kicker">04 · CATÁLOGO OFICIAL</div>
            <h2 style="margin:0;">Productos Destacados</h2>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:0.45rem;" role="group" aria-label="Filtrar productos por colección">
            <button type="button" class="btn btn-gold btn-sm" data-home-filter="all">Todos (${STORE_STATE.products.length})</button>
            <button type="button" class="btn btn-outline btn-sm" data-home-filter="featured">Destacados (${featured.length})</button>
            <button type="button" class="btn btn-outline btn-sm" data-home-filter="performance">Performance</button>
            <button type="button" class="btn btn-outline btn-sm" data-home-filter="football">Football</button>
            <button type="button" class="btn btn-outline btn-sm" data-home-filter="lifestyle">Lifestyle</button>
            <button type="button" class="btn btn-outline btn-sm" data-home-filter="accessories">Accessories</button>
          </div>
        </div>
        <div id="store-home-catalog-grid" class="store-products-grid">
          ${STORE_STATE.products.map(renderProductCard).join('')}
        </div>
      </div>
    </section>

    <!-- SECCIÓN 05 — CAMPAÑA EDITORIAL -->
    <section class="store-section">
      <div class="container">
        <div class="store-campaign-banner">
          <img src="/assets/store/banners/campaign-store-editorial.webp" alt="Campaña editorial Sport × Everyday FÚTEA Store" width="1344" height="756" loading="lazy" decoding="async">
          <div class="store-campaign-scrim"></div>
          <div class="store-campaign-content">
            <div class="store-eyebrow">05 · DIRECCIÓN EDITORIAL</div>
            <h2 style="color:#FFFFFF;margin-bottom:0.65rem;">De la cancha al ritmo diario.</h2>
            <p style="color:var(--futea-light-gray);margin-bottom:1.25rem;line-height:1.65;">
              FÚTEA Store traslada la precisión de nuestra tecnología deportiva a prendas sobrias, funcionales y sin exceso gráfico. Negro carbón, blanco puro y acentos mínimos en champagne gold.
            </p>
            <a href="/store/football" class="btn btn-gold" data-store-link="/store/football">Conocer FÚTEA Football →</a>
          </div>
        </div>
      </div>
    </section>

    <!-- SECCIÓN 06 — MODELO PREORDER TRANSPARENTE + CONSULTA DE PEDIDO -->
    <section class="store-section" id="como-funciona-preorder">
      <div class="container">
        <div class="store-section-head">
          <div>
            <div class="store-section-kicker">06 · MODELO PREORDER OFICIAL</div>
            <h2 style="margin:0;">Cómo Funciona Nuestra Preventa</h2>
            <p style="margin:0.45rem 0 0;color:var(--color-text-secondary);max-width:640px;">
              Sin contadores artificiales ni cobros simulados. Cada lote anuncia apertura, cierre y entrega estimada únicamente cuando están verificados.
            </p>
          </div>
        </div>

        <div class="preorder-steps-grid">
          <article class="preorder-step-card">
            <div class="preorder-step-num">01</div>
            <h3 style="font-size:1.05rem;margin-bottom:0.4rem;">Reserva transparente</h3>
            <p style="font-size:0.86rem;color:var(--color-text-secondary);margin:0;">Cuando un producto entra en estado <strong>PREORDER OPEN</strong> con precio oficial, eliges color y talla y registras tu pedido como invitado.</p>
          </article>
          <article class="preorder-step-card">
            <div class="preorder-step-num">02</div>
            <h3 style="font-size:1.05rem;margin-bottom:0.4rem;">Confirmación directa</h3>
            <p style="font-size:0.86rem;color:var(--color-text-secondary);margin:0;">Recibes tu código único (<code>FT-2026-XXXXX</code>) en estado <em>Pendiente de confirmación</em> para validar pago y envío sin pasarelas fingidas.</p>
          </article>
          <article class="preorder-step-card">
            <div class="preorder-step-num">03</div>
            <h3 style="font-size:1.05rem;margin-bottom:0.4rem;">Cierre y producción</h3>
            <p style="font-size:0.86rem;color:var(--color-text-secondary);margin:0;">Al cerrar la ventana de preventa, el lote pasa a <strong>In Production</strong> y luego a verificación unidad por unidad en <strong>Quality Control</strong>.</p>
          </article>
          <article class="preorder-step-card">
            <div class="preorder-step-num">04</div>
            <h3 style="font-size:1.05rem;margin-bottom:0.4rem;">Despacho trazable</h3>
            <p style="font-size:0.86rem;color:var(--color-text-secondary);margin:0;">Cuando tu lote llega a <strong>Ready to Ship</strong> y <strong>Shipped</strong>, puedes consultar cada avance en tiempo real con tu código.</p>
          </article>
        </div>

        <div class="pdp-info-box" style="margin-top:2rem;flex-direction:row;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;">
          <div>
            <strong style="color:var(--color-text-main);">¿Ya tienes un código de reserva?</strong>
            <div style="font-size:0.84rem;color:var(--color-text-secondary);">Consulta el estado actualizado de tu lote en cualquier momento.</div>
          </div>
          <form id="home-track-order-form" style="display:flex;gap:0.5rem;flex-wrap:wrap;">
            <label for="home-track-input" class="visually-hidden">Código de pedido</label>
            <input id="home-track-input" type="text" placeholder="Ej. FT-2026-12345" required style="padding:0.55rem 0.85rem;border-radius:var(--radius-xs);border:1px solid var(--border-medium);background:var(--color-bg);color:var(--color-text-main);font-family:var(--font-num);letter-spacing:0.06em;">
            <button type="submit" class="btn btn-outline-gold btn-sm">Consultar Estado</button>
          </form>
        </div>
      </div>
    </section>
  `;
}

// ============================================================================
// VISTA 2: COLECCIÓN (/store/performance, /football, /lifestyle, /accessories, /collections)
// ============================================================================
function renderCollectionView(collectionKey) {
  const isAll = collectionKey === 'collections';
  const meta = STORE_COLLECTIONS_FALLBACK(collectionKey);
  const list = isAll
    ? STORE_STATE.products
    : STORE_STATE.products.filter(p => p.collection === collectionKey);

  return `
    <section class="store-section" style="padding-top:3rem;">
      <div class="container">
        <nav class="breadcrumb-nav" aria-label="Ruta de navegación" style="justify-content:flex-start;">
          <a href="/">Inicio</a> <span aria-hidden="true">/</span>
          <a href="/store" data-store-link="/store">FÚTEA Store</a> <span aria-hidden="true">/</span>
          <span aria-current="page">${esc(meta.name)}</span>
        </nav>

        <div class="store-section-head" style="margin-top:0.75rem;">
          <div>
            <div class="store-section-kicker">${isAll ? '4 COLECCIONES OFICIALES' : `COLECCIÓN ${esc(meta.name.toUpperCase())}`}</div>
            <h1 style="margin:0;">${esc(meta.name)}</h1>
            <p style="margin:0.5rem 0 0;color:var(--color-text-secondary);max-width:620px;">${esc(meta.description)}</p>
          </div>
          <div class="numeric-compact" style="font-size:0.88rem;color:var(--futea-gold);font-weight:700;">
            ${list.length} ${list.length === 1 ? 'PRODUCTO' : 'PRODUCTOS'}
          </div>
        </div>

        <div class="store-products-grid">
          ${list.map(renderProductCard).join('')}
        </div>
      </div>
    </section>
  `;
}

function STORE_COLLECTIONS_FALLBACK(key) {
  if (STORE_STATE.collections[key]) return STORE_STATE.collections[key];
  return {
    name: 'Todas las Colecciones',
    description: 'Catálogo completo de las cuatro líneas oficiales de FÚTEA Store: Performance, Football, Lifestyle y Accessories.'
  };
}

// ============================================================================
// VISTA 3: FICHA DE PRODUCTO (/store/producto/[slug])
// ============================================================================
async function renderProductDetailView(slug) {
  const res = await fetch(`/api/store?slug=${encodeURIComponent(slug)}`);
  const payload = await res.json();

  if (!payload?.success || !payload.data?.product) {
    return `
      <section class="store-section">
        <div class="container text-center" style="padding:3rem 0;">
          <h1>Producto no encontrado</h1>
          <p style="color:var(--color-text-secondary);margin-bottom:1.5rem;">La ficha solicitada no está disponible o aún no ha sido publicada.</p>
          <a href="/store" class="btn btn-gold" data-store-link="/store">Volver a FÚTEA Store</a>
        </div>
      </section>
    `;
  }

  const p = payload.data.product;
  const related = payload.data.related || [];
  const variants = p.variants || [];

  const uniqueColors = [];
  for (const v of variants) {
    if (!uniqueColors.some(c => c.name === v.color_name)) {
      uniqueColors.push({ name: v.color_name, hex: v.color_hex });
    }
  }

  if (!STORE_STATE.selectedColor || !uniqueColors.some(c => c.name === STORE_STATE.selectedColor)) {
    STORE_STATE.selectedColor = uniqueColors[0]?.name || null;
  }

  const colorVariants = variants.filter(v => v.color_name === STORE_STATE.selectedColor);
  if (!STORE_STATE.selectedSize || !colorVariants.some(v => v.size === STORE_STATE.selectedSize)) {
    STORE_STATE.selectedSize = colorVariants.find(v => v.is_available)?.size || colorVariants[0]?.size || null;
  }

  const activeVariant = colorVariants.find(v => v.size === STORE_STATE.selectedSize) || variants[0] || null;
  const effectivePrice = activeVariant?.price_override ?? p.price;
  const canBuyNow = Boolean(p.status_meta?.canOrder && activeVariant?.is_available && effectivePrice && Number(effectivePrice) > 0);

  const slotDefs = [
    { key: 'frontal', label: '01 Frontal' },
    { key: 'posterior', label: '02 Posterior' },
    { key: 'detalles', label: '03 Detalles' },
    { key: 'en_uso', label: '04 En uso' },
    { key: 'editorial', label: '05 Editorial' }
  ];
  const activeSlotKey = slotDefs.some(s => s.key === STORE_STATE.selectedGallerySlot) ? STORE_STATE.selectedGallerySlot : 'frontal';
  const mainImg = p.media_slots?.[activeSlotKey] || p.media_slots?.frontal || `/assets/store/placeholders/${p.slug}-01.svg`;
  const colName = p.collection_meta?.name || p.collection;

  return `
    <section class="store-section" style="padding-top:2.5rem;">
      <div class="container">
        <nav class="breadcrumb-nav" aria-label="Ruta de navegación" style="justify-content:flex-start;margin-bottom:1.5rem;">
          <a href="/">Inicio</a> <span aria-hidden="true">/</span>
          <a href="/store" data-store-link="/store">FÚTEA Store</a> <span aria-hidden="true">/</span>
          <a href="/store/${esc(p.collection)}" data-store-link="/store/${esc(p.collection)}">${esc(colName)}</a> <span aria-hidden="true">/</span>
          <span aria-current="page">${esc(p.name)}</span>
        </nav>

        <div class="pdp-grid" data-pdp-slug="${esc(p.slug)}">
          <!-- GALERÍA DE 5 SLOTS OFICIALES (4:5) -->
          <div class="pdp-gallery">
            <div class="pdp-main-frame">
              <img id="pdp-main-img" src="${esc(mainImg)}" alt="${esc(p.name)} — ${esc(activeSlotKey)}" width="800" height="1000" fetchpriority="high" decoding="async">
              <div class="store-product-badges">
                ${renderBadge(p)}
                ${p.media_slots?.is_placeholder ? '<span class="store-badge">VISTA CONCEPTUAL · FOTO OFICIAL PENDIENTE</span>' : ''}
              </div>
            </div>
            <div class="pdp-thumbs" role="group" aria-label="Vistas fotográficas del producto">
              ${slotDefs.map(s => {
                const url = p.media_slots?.[s.key] || mainImg;
                return `
                  <button type="button" class="pdp-thumb-btn ${s.key === activeSlotKey ? 'active' : ''}" data-pdp-slot="${esc(s.key)}" title="${esc(s.label)}" aria-label="${esc(s.label)}">
                    <img src="${esc(url)}" alt="${esc(p.name)} ${esc(s.label)}" width="160" height="200" loading="lazy" decoding="async">
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <!-- PANEL DE FICHA TÉCNICA Y VARIANTES -->
          <div class="pdp-panel">
            <div>
              <div class="pdp-sku-row">
                <span>${esc(colName.toUpperCase())}</span>
                <span id="pdp-active-sku">SKU: ${esc(activeVariant?.sku || p.sku_base)}</span>
              </div>
              <h1 style="margin:0.35rem 0 0.65rem;font-size:clamp(1.85rem,3.5vw,2.6rem);">${esc(p.name)}</h1>
              <div style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap;">
                <div id="pdp-active-price" style="font-size:1.45rem;">${renderPrice(effectivePrice)}</div>
                <span class="store-badge ${p.commercial_status === 'PREORDER_OPEN' ? 'store-badge-gold' : ''}">
                  ${esc(p.status_meta?.label || p.commercial_status)}
                </span>
              </div>
            </div>

            <p style="margin:0;color:var(--color-text-secondary);line-height:1.68;">${esc(p.description)}</p>

            <!-- Selector de Color -->
            ${uniqueColors.length ? `
              <div>
                <div style="font-size:0.8rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:0.55rem;">
                  Color: <span style="color:var(--color-text-secondary);font-weight:500;">${esc(STORE_STATE.selectedColor)}</span>
                </div>
                <div class="pdp-swatches" role="group" aria-label="Seleccionar color">
                  ${uniqueColors.map(c => `
                    <button type="button" class="pdp-swatch-btn ${c.name === STORE_STATE.selectedColor ? 'active' : ''}" data-pdp-color="${esc(c.name)}" aria-pressed="${c.name === STORE_STATE.selectedColor}">
                      <span class="pdp-swatch-dot" style="background:${esc(c.hex)};"></span>
                      <span>${esc(c.name)}</span>
                    </button>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            <!-- Selector de Talla + Guía de Tallas -->
            ${colorVariants.length ? `
              <div>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;margin-bottom:0.55rem;">
                  <span style="font-size:0.8rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;">
                    Talla: <span style="color:var(--color-text-secondary);font-weight:500;">${esc(STORE_STATE.selectedSize)}</span>
                  </span>
                  ${p.size_guide ? `<button type="button" id="btn-open-size-guide" style="background:none;border:none;color:var(--futea-gold);font-size:0.8rem;font-weight:700;cursor:pointer;text-decoration:underline;">Guía de tallas</button>` : ''}
                </div>
                <div class="pdp-sizes" role="group" aria-label="Seleccionar talla">
                  ${colorVariants.map(v => `
                    <button type="button" class="pdp-size-btn ${v.size === STORE_STATE.selectedSize ? 'active' : ''}" data-pdp-size="${esc(v.size)}" ${v.is_available ? '' : 'disabled'} aria-pressed="${v.size === STORE_STATE.selectedSize}">
                      ${esc(v.size)}
                    </button>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            <!-- Acción Principal Honesta según Estado Comercial Real -->
            <div style="display:flex;flex-direction:column;gap:0.65rem;">
              ${canBuyNow ? `
                <button type="button" id="btn-pdp-add-cart" class="btn btn-gold btn-lg" style="width:100%;justify-content:center;">
                  ${p.commercial_status === 'PREORDER_OPEN' ? 'Reservar en Preventa — Añadir a la Bolsa →' : 'Añadir a la Bolsa →'}
                </button>
              ` : `
                <a href="/contacto/?tipo=comercial&producto=${encodeURIComponent(p.name)}" class="btn btn-outline-gold btn-lg" style="width:100%;justify-content:center;">
                  ${esc(p.status_meta?.label || 'Próximo lanzamiento')} — Consultar Disponibilidad →
                </a>
                <p style="font-size:0.78rem;color:var(--color-text-muted);margin:0;">
                  ${esc(p.status_meta?.description || 'Disponible próximamente al abrir la ventana oficial de preventa.')}
                </p>
              `}
            </div>

            <!-- Información de Preventa y Especificaciones Verificadas -->
            <div class="pdp-info-box">
              <div><strong>Estado comercial:</strong> ${esc(p.status_meta?.label || p.commercial_status)}</div>
              ${p.preorder_open_at ? `<div><strong>Apertura de preventa:</strong> <span class="numeric-compact">${esc(p.preorder_open_at)}</span></div>` : ''}
              ${p.preorder_close_at ? `<div><strong>Cierre de preventa:</strong> <span class="numeric-compact">${esc(p.preorder_close_at)}</span></div>` : ''}
              ${p.estimated_delivery ? `<div><strong>Entrega estimada:</strong> <span class="numeric-compact">${esc(p.estimated_delivery)}</span></div>` : '<div><strong>Fechas de lote:</strong> Por anunciar previo a apertura oficial.</div>'}
              ${p.min_order_qty > 1 ? `<div><strong>Cantidad mínima:</strong> <span class="numeric-compact">${p.min_order_qty}</span> unidades</div>` : ''}
              <div><strong>Materiales:</strong> ${esc(p.materials)}</div>
              <div><strong>Cuidados:</strong> ${esc(p.care_instructions)}</div>
              ${p.payment_terms ? `<div><strong>Pago:</strong> ${esc(p.payment_terms)}</div>` : ''}
              ${p.purchase_terms ? `<div><strong>Condiciones:</strong> ${esc(p.purchase_terms)}</div>` : ''}
            </div>
          </div>
        </div>

        <!-- PRODUCTOS RELACIONADOS -->
        ${related.length ? `
          <div style="margin-top:4rem;padding-top:3rem;border-top:1px solid var(--border-subtle);">
            <div class="store-section-head">
              <div>
                <div class="store-section-kicker">COMPLETA TU EQUIPAMIENTO</div>
                <h2 style="margin:0;">Productos Relacionados</h2>
              </div>
            </div>
            <div class="store-products-grid">
              ${related.map(renderProductCard).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    </section>
  `;
}

// ============================================================================
// VISTA 4: CARRITO Y CHECKOUT INVITADO (/store/carrito)
// ============================================================================
function renderCartCheckoutView() {
  const items = getCartItems();
  const subtotal = getCartTotal();

  return `
    <section class="store-section" style="padding-top:2.5rem;">
      <div class="container">
        <nav class="breadcrumb-nav" aria-label="Ruta de navegación" style="justify-content:flex-start;margin-bottom:1.25rem;">
          <a href="/">Inicio</a> <span aria-hidden="true">/</span>
          <a href="/store" data-store-link="/store">FÚTEA Store</a> <span aria-hidden="true">/</span>
          <span aria-current="page">Bolsa y Reserva</span>
        </nav>

        <div class="store-section-kicker">CHECKOUT INVITADO · SIN REGISTRO OBLIGATORIO</div>
        <h1 style="margin:0 0 2rem;">Tu Bolsa FÚTEA Store</h1>

        ${items.length === 0 ? `
          <div class="pdp-info-box" style="text-align:center;padding:3rem 1.5rem;align-items:center;">
            <p style="font-size:1rem;color:var(--color-text-secondary);margin:0 0 1.25rem;">Aún no tienes artículos en tu bolsa.</p>
            <a href="/store" class="btn btn-gold" data-store-link="/store">Explorar Colecciones →</a>
          </div>
        ` : `
          <div class="checkout-grid">
            <!-- Lista de Artículos con Edición de Variantes y Cantidades -->
            <div class="pdp-info-box" style="gap:1rem;">
              <h2 style="font-size:1.15rem;margin:0;padding-bottom:0.75rem;border-bottom:1px solid var(--border-subtle);">Artículos seleccionados</h2>
              ${items.map(item => {
                const catalogProd = STORE_STATE.products.find(p => p.slug === item.slug);
                const availVars = (catalogProd?.variants || []).filter(v => v.is_available);
                const key = esc(item.sku || item.id);
                return `
                  <div style="display:flex;gap:1rem;padding-bottom:1rem;border-bottom:1px solid var(--border-subtle);align-items:flex-start;">
                    <img src="${esc(item.image)}" alt="${esc(item.name)}" width="76" height="95" style="width:76px;height:95px;object-fit:cover;border-radius:var(--radius-xs);border:1px solid var(--border-subtle);">
                    <div style="flex:1;min-width:0;">
                      <div style="display:flex;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;">
                        <a href="/store/producto/${esc(item.slug)}" data-store-link="/store/producto/${esc(item.slug)}" style="font-weight:700;color:var(--color-text-main);text-decoration:none;">${esc(item.name)}</a>
                        <span class="numeric-compact" style="font-weight:700;color:var(--futea-gold);">${formatCOP(item.price * item.quantity)}</span>
                      </div>
                      <div class="numeric-compact" style="font-size:0.74rem;color:var(--color-text-muted);margin:0.2rem 0 0.5rem;">SKU: ${esc(item.sku)}</div>

                      ${availVars.length > 1 ? `
                        <label style="font-size:0.74rem;color:var(--color-text-muted);display:block;margin-bottom:0.25rem;">Cambiar variante:</label>
                        <select class="cart-variant-select" data-old-key="${key}" style="padding:0.35rem 0.6rem;border-radius:var(--radius-xs);border:1px solid var(--border-medium);background:var(--color-bg);color:var(--color-text-main);font-size:0.8rem;margin-bottom:0.65rem;max-width:100%;">
                          ${availVars.map(v => `
                            <option value="${esc(v.sku)}" ${v.sku === item.sku ? 'selected' : ''}>${esc(v.color_name)} — Talla ${esc(v.size)} (${esc(v.sku)})</option>
                          `).join('')}
                        </select>
                      ` : `<div style="font-size:0.8rem;color:var(--color-text-secondary);margin-bottom:0.5rem;">${esc([item.color, item.size].filter(Boolean).join(' · '))}</div>`}

                      <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;">
                        <div style="display:inline-flex;align-items:center;gap:0.5rem;">
                          <button type="button" class="btn btn-outline btn-sm" data-cart-qty="${key}" data-delta="-1" aria-label="Reducir cantidad">−</button>
                          <span class="numeric-compact" style="font-weight:700;min-width:24px;text-align:center;">${item.quantity}</span>
                          <button type="button" class="btn btn-outline btn-sm" data-cart-qty="${key}" data-delta="1" aria-label="Aumentar cantidad">+</button>
                        </div>
                        <button type="button" data-cart-remove="${key}" style="background:none;border:none;color:var(--color-text-muted);font-size:0.78rem;cursor:pointer;text-decoration:underline;">Eliminar</button>
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}

              <div style="display:flex;flex-direction:column;gap:0.45rem;padding-top:0.5rem;">
                <div style="display:flex;justify-content:space-between;">
                  <span style="color:var(--color-text-secondary);">Subtotal</span>
                  <strong class="numeric-compact">${formatCOP(subtotal)}</strong>
                </div>
                <div style="display:flex;justify-content:space-between;">
                  <span style="color:var(--color-text-secondary);">Envío</span>
                  <span style="font-size:0.84rem;color:var(--color-text-muted);">Por coordinar según ciudad</span>
                </div>
                <div style="display:flex;justify-content:space-between;padding-top:0.65rem;border-top:1px solid var(--border-subtle);font-size:1.15rem;">
                  <strong>Total estimado</strong>
                  <strong class="numeric-compact" style="color:var(--futea-gold);">${formatCOP(subtotal)}</strong>
                </div>
              </div>
            </div>

            <!-- Formulario de Pedido Invitado (Accesible + Modern Web Guidance) -->
            <form id="store-guest-checkout-form" class="pdp-info-box" novalidate>
              <h2 style="font-size:1.15rem;margin:0 0 0.25rem;">Datos para tu Reserva</h2>
              <p style="font-size:0.82rem;color:var(--color-text-muted);margin:0 0 1rem;">
                No realizamos cobros automáticos en este paso. Tu pedido se registra en nuestro sistema con código de seguimiento y confirmación directa.
              </p>

              <div class="store-form-field">
                <label for="co-name">Nombre completo</label>
                <input id="co-name" name="customer_name" type="text" autocomplete="name" required minlength="3" data-error="co-name-err">
                <div id="co-name-err" class="store-field-error">Error: ingresa tu nombre completo (mínimo 3 caracteres).</div>
              </div>

              <div class="store-form-field">
                <label for="co-email">Correo electrónico</label>
                <span id="co-email-hint" class="store-form-hint">Formato: nombre@correo.com</span>
                <input id="co-email" name="customer_email" type="email" autocomplete="email" required aria-describedby="co-email-hint" data-error="co-email-err">
                <div id="co-email-err" class="store-field-error">Error: ingresa un correo electrónico válido.</div>
              </div>

              <div class="store-form-field">
                <label for="co-phone">Teléfono / WhatsApp</label>
                <input id="co-phone" name="customer_phone" type="tel" autocomplete="tel" required minlength="7" data-error="co-phone-err">
                <div id="co-phone-err" class="store-field-error">Error: ingresa un número de teléfono o WhatsApp válido.</div>
              </div>

              <div class="store-form-field">
                <label for="co-city">Ciudad / Municipio</label>
                <input id="co-city" name="customer_city" type="text" autocomplete="address-level2" required minlength="2" data-error="co-city-err">
                <div id="co-city-err" class="store-field-error">Error: indica tu ciudad para coordinar el envío.</div>
              </div>

              <div class="store-form-field">
                <label for="co-address">Dirección de entrega</label>
                <textarea id="co-address" name="customer_address" rows="2" autocomplete="street-address" required data-error="co-addr-err"></textarea>
                <div id="co-addr-err" class="store-field-error">Error: ingresa la dirección donde recibirás tu pedido.</div>
              </div>

              <div class="store-form-field">
                <label for="co-notes">Notas adicionales (opcional)</label>
                <textarea id="co-notes" name="customer_notes" rows="2" placeholder="Indicaciones de entrega o consulta de talla"></textarea>
              </div>

              <div id="checkout-submit-feedback" role="alert" style="font-size:0.84rem;color:var(--color-error);display:none;"></div>

              <button type="submit" id="btn-submit-order" class="btn btn-gold btn-lg" style="width:100%;justify-content:center;">
                Registrar Pedido de Preventa →
              </button>
            </form>
          </div>
        `}
      </div>
    </section>
  `;
}

// ============================================================================
// VISTA 5: CONFIRMACIÓN Y CONSULTA DE PEDIDO (/store/pedido/[id])
// ============================================================================
async function renderOrderTrackingView(orderCode) {
  const cleanCode = (orderCode || '').trim().toUpperCase();

  if (!cleanCode) {
    return `
      <section class="store-section" style="padding-top:3rem;">
        <div class="container" style="max-width:620px;">
          <div class="store-section-kicker">SEGUIMIENTO OFICIAL PREORDER</div>
          <h1 style="margin:0 0 0.75rem;">Consulta tu Pedido</h1>
          <p style="color:var(--color-text-secondary);margin-bottom:1.5rem;">
            Ingresa el código recibido al registrar tu reserva (formato <code>FT-2026-XXXXX</code>) para ver el estado actualizado del lote.
          </p>
          <form id="order-lookup-form" class="pdp-info-box">
            <div class="store-form-field" style="margin-bottom:0.75rem;">
              <label for="lookup-code">Código de pedido</label>
              <input id="lookup-code" type="text" placeholder="FT-2026-12345" required pattern="FT-[0-9]{4}-[0-9]{4,6}">
            </div>
            <button type="submit" class="btn btn-gold" style="justify-content:center;">Consultar Estado →</button>
          </form>
        </div>
      </section>
    `;
  }

  const res = await fetch(`/api/orders?code=${encodeURIComponent(cleanCode)}`);
  const payload = await res.json();

  if (!payload?.success || !payload.data?.order) {
    return `
      <section class="store-section" style="padding-top:3rem;">
        <div class="container text-center" style="max-width:620px;">
          <div class="store-section-kicker">CONSULTA DE PEDIDO</div>
          <h1>Pedido no encontrado</h1>
          <p style="color:var(--color-text-secondary);margin-bottom:1.5rem;">${esc(payload?.error || 'Verifica el código e inténtalo nuevamente.')}</p>
          <a href="/store/pedido/" class="btn btn-outline-gold" data-store-link="/store/pedido/">Intentar con otro código</a>
        </div>
      </section>
    `;
  }

  const o = payload.data.order;
  const timeline = payload.data.timeline || [];
  const currentStep = o.status_meta?.step ?? 2;
  const payText = o.payment_status === 'CONFIRMED'
    ? 'Pago confirmado por el equipo FÚTEA'
    : (o.payment_status === 'REFUNDED' ? 'Reembolsado' : 'Pendiente de confirmación (sin cobro automático)');

  return `
    <section class="store-section" style="padding-top:2.5rem;">
      <div class="container" style="max-width:860px;">
        <div class="store-section-kicker">REGISTRO OFICIAL FÚTEA STORE</div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap;margin-bottom:1.25rem;">
          <h1 style="margin:0;">Pedido <span class="numeric-compact" style="color:var(--futea-gold);">${esc(o.order_code)}</span></h1>
          <span class="store-badge store-badge-gold">${esc(o.status_meta?.label || o.status)}</span>
        </div>

        <div class="pdp-info-box" style="margin-bottom:1.5rem;">
          <div><strong>Titular:</strong> ${esc(o.customer_first_name)} · ${esc(o.customer_city)}</div>
          <div><strong>Estado de pago:</strong> ${esc(payText)}</div>
          <div><strong>Fecha de registro:</strong> <span class="numeric-compact">${esc(o.created_at)}</span></div>
        </div>

        <h2 style="font-size:1.1rem;margin-bottom:0.5rem;">Línea de Tiempo de Preventa</h2>
        <div class="order-timeline">
          ${timeline.map(st => {
            const cls = st.code === o.status ? 'current' : (st.step < currentStep ? 'done' : '');
            return `
              <div class="order-timeline-step ${cls}">
                <div class="numeric-compact" style="font-size:0.72rem;color:var(--futea-gold);">PASO 0${st.step - 1}</div>
                <div style="font-weight:700;font-size:0.86rem;margin-top:0.2rem;">${esc(st.label)}</div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="pdp-info-box">
          <h2 style="font-size:1.08rem;margin:0 0 0.5rem;">Resumen de Artículos</h2>
          ${(o.items || []).map(it => `
            <div style="display:flex;justify-content:space-between;gap:1rem;padding:0.55rem 0;border-bottom:1px solid var(--border-subtle);flex-wrap:wrap;">
              <div>
                <strong>${esc(it.quantity)}× ${esc(it.name)}</strong>
                <div style="font-size:0.78rem;color:var(--color-text-muted);">${esc(it.color_name)} · Talla ${esc(it.size)} · <span class="numeric-compact">${esc(it.sku)}</span></div>
              </div>
              <div class="numeric-compact" style="font-weight:700;">${formatCOP(it.line_total)}</div>
            </div>
          `).join('')}
          <div style="display:flex;justify-content:space-between;padding-top:0.75rem;font-size:1.1rem;">
            <strong>Total registrado</strong>
            <strong class="numeric-compact" style="color:var(--futea-gold);">${formatCOP(o.total)}</strong>
          </div>
        </div>

        <div style="display:flex;gap:0.85rem;flex-wrap:wrap;margin-top:1.75rem;">
          <button type="button" id="btn-order-whatsapp" class="btn btn-gold" data-order-code="${esc(o.order_code)}">
            Confirmar Pago y Entrega por WhatsApp →
          </button>
          <a href="/store" class="btn btn-outline" data-store-link="/store">Seguir Explorando FÚTEA Store</a>
        </div>
      </div>
    </section>
  `;
}

// ============================================================================
// RENDERIZADOR PRINCIPAL Y BINDING DE EVENTOS
// ============================================================================
async function renderCurrentRoute() {
  const root = document.getElementById('store-root');
  if (!root) return;

  try {
    await ensureCatalogLoaded();
  } catch (err) {
    root.innerHTML = `<section class="store-section"><div class="container text-center"><h1>Error cargando FÚTEA Store</h1><p>${esc(err.message)}</p></div></section>`;
    return;
  }

  const pathname = window.location.pathname.replace(/\/+$/, '') || '/store';
  const parts = pathname.split('/').filter(Boolean); // ['store', sub, param]
  const sub = (parts[1] || '').toLowerCase();
  const param = parts[2] || '';

  highlightActiveSubnav(pathname);

  if (!sub || sub === 'index.html') {
    root.innerHTML = renderStoreHome();
    bindHomeEvents();
  } else if (STORE_STATE.collections[sub] || sub === 'collections') {
    root.innerHTML = renderCollectionView(sub);
  } else if (sub === 'producto' && param) {
    root.innerHTML = await renderProductDetailView(param);
    bindProductDetailEvents(param);
  } else if (sub === 'carrito') {
    root.innerHTML = renderCartCheckoutView();
    bindCartCheckoutEvents();
  } else if (sub === 'pedido') {
    root.innerHTML = await renderOrderTrackingView(param);
    bindOrderTrackingEvents();
  } else {
    root.innerHTML = renderStoreHome();
    bindHomeEvents();
  }
}

function bindHomeEvents() {
  const filterBtns = document.querySelectorAll('[data-home-filter]');
  const grid = document.getElementById('store-home-catalog-grid');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const f = btn.getAttribute('data-home-filter');
      filterBtns.forEach(b => {
        b.classList.toggle('btn-gold', b === btn);
        b.classList.toggle('btn-outline', b !== btn);
      });
      let list = STORE_STATE.products;
      if (f === 'featured') list = list.filter(p => p.is_featured);
      else if (f !== 'all') list = list.filter(p => p.collection === f);
      if (grid) grid.innerHTML = list.map(renderProductCard).join('');
    });
  });

  const trackForm = document.getElementById('home-track-order-form');
  if (trackForm) {
    trackForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = document.getElementById('home-track-input')?.value.trim().toUpperCase();
      if (val) navigateStore(`/store/pedido/${encodeURIComponent(val)}`);
    });
  }
}

function bindProductDetailEvents(slug) {
  const p = STORE_STATE.products.find(x => x.slug === slug);

  document.querySelectorAll('[data-pdp-slot]').forEach(btn => {
    btn.addEventListener('click', () => {
      STORE_STATE.selectedGallerySlot = btn.getAttribute('data-pdp-slot');
      renderCurrentRoute();
    });
  });

  document.querySelectorAll('[data-pdp-color]').forEach(btn => {
    btn.addEventListener('click', () => {
      STORE_STATE.selectedColor = btn.getAttribute('data-pdp-color');
      STORE_STATE.selectedSize = null;
      renderCurrentRoute();
    });
  });

  document.querySelectorAll('[data-pdp-size]').forEach(btn => {
    btn.addEventListener('click', () => {
      STORE_STATE.selectedSize = btn.getAttribute('data-pdp-size');
      renderCurrentRoute();
    });
  });

  const sizeGuideBtn = document.getElementById('btn-open-size-guide');
  if (sizeGuideBtn && p?.size_guide) {
    sizeGuideBtn.addEventListener('click', () => {
      const dialog = document.getElementById('store-size-dialog');
      const body = document.getElementById('store-size-dialog-body');
      if (!dialog || !body) return;
      const keys = Object.keys(p.size_guide[0] || {});
      const labels = { size: 'Talla', chest: 'Pecho', waist: 'Cintura', length: 'Largo', shoe: 'Calzado', fit: 'Ajuste' };
      body.innerHTML = `
        <table class="store-size-table">
          <thead><tr>${keys.map(k => `<th>${esc(labels[k] || k)}</th>`).join('')}</tr></thead>
          <tbody>
            ${p.size_guide.map(row => `<tr>${keys.map(k => `<td>${esc(row[k])}</td>`).join('')}</tr>`).join('')}
          </tbody>
        </table>
      `;
      dialog.showModal();
    });
  }

  const addBtn = document.getElementById('btn-pdp-add-cart');
  if (addBtn && p) {
    addBtn.addEventListener('click', () => {
      const variant = (p.variants || []).find(
        v => v.color_name === STORE_STATE.selectedColor && v.size === STORE_STATE.selectedSize
      ) || p.variants?.[0];
      if (!variant) return;
      addToCart({
        productId: p.id,
        slug: p.slug,
        sku: variant.sku,
        name: p.name,
        color: variant.color_name,
        size: variant.size,
        price: variant.price_override ?? p.price,
        image: p.media_slots?.frontal,
        commercialStatus: p.commercial_status,
        estimatedDelivery: p.estimated_delivery || ''
      });
    });
  }
}

function bindCartCheckoutEvents() {
  document.querySelectorAll('[data-cart-qty]').forEach(btn => {
    btn.addEventListener('click', () => {
      updateQuantity(btn.getAttribute('data-cart-qty'), Number(btn.getAttribute('data-delta')));
      renderCurrentRoute();
    });
  });

  document.querySelectorAll('[data-cart-remove]').forEach(btn => {
    btn.addEventListener('click', () => {
      removeFromCart(btn.getAttribute('data-cart-remove'));
      renderCurrentRoute();
    });
  });

  document.querySelectorAll('.cart-variant-select').forEach(sel => {
    sel.addEventListener('change', () => {
      const oldKey = sel.getAttribute('data-old-key');
      const newSku = sel.value;
      const item = getCartItems().find(i => String(i.sku || i.id) === oldKey);
      const prod = STORE_STATE.products.find(p => p.slug === item?.slug);
      const v = (prod?.variants || []).find(x => x.sku === newSku);
      if (v) {
        updateVariant(oldKey, { ...v, price: v.price_override ?? prod.price });
        renderCurrentRoute();
      }
    });
  });

  const form = document.getElementById('store-guest-checkout-form');
  if (form) {
    bindAccessibleValidation(form);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const feedback = document.getElementById('checkout-submit-feedback');
      const submitBtn = document.getElementById('btn-submit-order');

      if (!form.checkValidity()) {
        const firstInvalid = form.querySelector(':invalid');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const fd = new FormData(form);
      const payload = {
        customer_name: fd.get('customer_name'),
        customer_email: fd.get('customer_email'),
        customer_phone: fd.get('customer_phone'),
        customer_city: fd.get('customer_city'),
        customer_address: fd.get('customer_address'),
        customer_notes: fd.get('customer_notes'),
        items: getCartItems().map(i => ({ slug: i.slug, sku: i.sku, quantity: i.quantity }))
      };

      submitBtn.disabled = true;
      submitBtn.textContent = 'Registrando pedido…';
      if (feedback) feedback.style.display = 'none';

      try {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'No se pudo registrar el pedido.');
        }
        clearCart();
        navigateStore(`/store/pedido/${encodeURIComponent(data.data.order_code)}`);
      } catch (err) {
        if (feedback) {
          feedback.textContent = err.message;
          feedback.style.display = 'block';
        }
        submitBtn.disabled = false;
        submitBtn.textContent = 'Registrar Pedido de Preventa →';
      }
    });
  }
}

function bindOrderTrackingEvents() {
  const lookupForm = document.getElementById('order-lookup-form');
  if (lookupForm) {
    lookupForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = document.getElementById('lookup-code')?.value.trim().toUpperCase();
      if (code) navigateStore(`/store/pedido/${encodeURIComponent(code)}`);
    });
  }

  const waBtn = document.getElementById('btn-order-whatsapp');
  if (waBtn) {
    waBtn.addEventListener('click', () => {
      const code = waBtn.getAttribute('data-order-code');
      window.futeaCart.checkoutViaWhatsApp('573244996830', code);
    });
  }
}

// Interceptar enlaces internos /store/* para navegación instantánea
document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-store-link]');
  if (link && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
    e.preventDefault();
    STORE_STATE.selectedGallerySlot = 'frontal';
    STORE_STATE.selectedColor = null;
    STORE_STATE.selectedSize = null;
    navigateStore(link.getAttribute('data-store-link'));
    return;
  }

  const policyBtn = e.target.closest('[data-policy-open]');
  if (policyBtn) {
    const key = policyBtn.getAttribute('data-policy-open');
    const doc = POLICY_DOCS[key];
    const dialog = document.getElementById('store-policy-dialog');
    const titleEl = document.getElementById('policy-dialog-title');
    const bodyEl = document.getElementById('store-policy-dialog-body');
    if (doc && dialog && titleEl && bodyEl) {
      titleEl.textContent = doc.title;
      bodyEl.innerHTML = doc.html;
      dialog.showModal();
    }
  }
});

window.addEventListener('popstate', () => renderCurrentRoute());

document.addEventListener('DOMContentLoaded', () => {
  setupDialogLightDismiss(document.getElementById('store-size-dialog'));
  setupDialogLightDismiss(document.getElementById('store-policy-dialog'));
  renderCurrentRoute();
});
