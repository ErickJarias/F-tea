/* ==========================================================================
   FÚTEA — COMPONENTES REUTILIZABLES DE MARCA & GESTOR DE TEMAS (CLARO / OSCURO)
   Consume exclusivamente los artes maestros originales en /assets/brand/logo/
   ========================================================================== */

export const BRAND_LOGO_MAP = {
  primary: {
    dark: '/assets/brand/logo/primary/futea-primary-white.png',
    light: '/assets/brand/logo/primary/futea-primary-black.png'
  },
  vertical: {
    dark: '/assets/brand/logo/vertical/futea-vertical-white.png',
    light: '/assets/brand/logo/vertical/futea-vertical-black.png'
  },
  horizontal: {
    dark: '/assets/brand/logo/horizontal/futea-wordmark-white.png',
    light: '/assets/brand/logo/horizontal/futea-wordmark-black.png'
  },
  monochrome: {
    dark: '/assets/brand/logo/monochrome/futea-mono-white.png',
    light: '/assets/brand/logo/monochrome/futea-mono-black.png'
  },
  logomark: {
    dark: '/assets/brand/logo/logomark/futea-logomark-white.png',
    light: '/assets/brand/logo/logomark/futea-logomark-black.png'
  },
  'special-gold': {
    dark: '/assets/brand/logo/special-gold/futea-vertical-gold.png',
    light: '/assets/brand/logo/special-gold/futea-vertical-gold.png'
  },
  'special-gold-horizontal': {
    dark: '/assets/brand/logo/special-gold/futea-wordmark-gold.png',
    light: '/assets/brand/logo/special-gold/futea-wordmark-gold.png'
  },
  'special-gold-logomark': {
    dark: '/assets/brand/logo/special-gold/futea-logomark-gold.png',
    light: '/assets/brand/logo/special-gold/futea-logomark-gold.png'
  }
};

const LOGO_SIZE_HEIGHT = {
  xs: '20px',
  sm: '26px',
  md: '34px',
  lg: '48px',
  xl: '72px'
};

export function getActiveTheme() {
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

export function resolveBrandLogoSrc(variant = 'primary', background = 'auto') {
  const entry = BRAND_LOGO_MAP[variant] || BRAND_LOGO_MAP.primary;
  const effectiveBg = background === 'auto' ? getActiveTheme() : background;
  return effectiveBg === 'light' ? entry.light : entry.dark;
}

/**
 * Web Component nativo reutilizable: <futea-logo>
 * Atributos soportados:
 *  - variant: primary | vertical | horizontal | monochrome | logomark | special-gold | special-gold-horizontal | special-gold-logomark
 *  - size: xs | sm | md | lg | xl
 *  - max-width: ej. "140px"
 *  - background: auto | dark | light
 *  - alt: texto alternativo accesible
 */
class FuteaBrandLogoElement extends HTMLElement {
  static get observedAttributes() {
    return ['variant', 'size', 'max-width', 'background', 'alt'];
  }

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    this.render();
  }

  render() {
    const variant = this.getAttribute('variant') || 'horizontal';
    const size = this.getAttribute('size') || 'sm';
    const maxWidth = this.getAttribute('max-width') || '160px';
    const background = this.getAttribute('background') || 'auto';
    const alt = this.getAttribute('alt') || 'FÚTEA';

    const height = LOGO_SIZE_HEIGHT[size] || size;
    const src = resolveBrandLogoSrc(variant, background);

    let img = this.querySelector('img');
    if (!img) {
      img = document.createElement('img');
      img.className = 'brand-logo-asset';
      img.decoding = 'async';
      this.appendChild(img);
    }

    img.src = src;
    img.alt = alt;
    img.style.height = height;
    img.style.width = 'auto';
    img.style.maxWidth = maxWidth;
    img.style.objectFit = 'contain';
    img.style.display = 'block';
    img.style.filter = 'none';
  }
}

if (!customElements.get('futea-logo')) {
  customElements.define('futea-logo', FuteaBrandLogoElement);
}

/**
 * Sincroniza todos los logotipos (<futea-logo> y <img data-brand-variant>) con el tema activo
 */
export function syncBrandLogos() {
  document.querySelectorAll('futea-logo').forEach(el => {
    if (typeof el.render === 'function') el.render();
  });

  document.querySelectorAll('img[data-brand-variant]').forEach(img => {
    const variant = img.getAttribute('data-brand-variant') || 'horizontal';
    const bg = img.getAttribute('data-brand-bg') || 'auto';
    img.src = resolveBrandLogoSrc(variant, bg);
  });
}

/**
 * Helpers programáticos de componentes de marca (reutilizables en JS/DOM)
 */
export function createNumericElement({ value, type = 'stat', label = '' } = {}) {
  const wrapper = document.createElement('span');
  wrapper.className = `numeric-${type}`;
  wrapper.textContent = String(value ?? '');
  if (label) wrapper.setAttribute('aria-label', label);
  return wrapper;
}

export function createBrandBadge({ text, variant = 'neutral' } = {}) {
  const span = document.createElement('span');
  const map = {
    neutral: 'brand-badge',
    gold: 'brand-badge brand-badge-gold',
    success: 'brand-badge brand-badge-success',
    error: 'brand-badge brand-badge-error',
    warning: 'brand-badge brand-badge-warning',
    info: 'brand-badge brand-badge-info'
  };
  span.className = map[variant] || map.neutral;
  span.textContent = text || '';
  return span;
}

/**
 * Gestor de Temas Oficiales (Dark Mode / Light Mode) con persistencia y accesibilidad
 */
const THEME_STORAGE_KEY = 'futea_theme';

export function applyBrandTheme(theme, persist = true) {
  const validTheme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', validTheme);
  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, validTheme);
    } catch (_) {}
  }

  syncBrandLogos();
  updateThemeButtonsUI(validTheme);

  window.dispatchEvent(new CustomEvent('futea:themechange', { detail: { theme: validTheme } }));
}

function updateThemeButtonsUI(theme) {
  const isLight = theme === 'light';
  const sunIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
  const moonIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';

  document.querySelectorAll('.theme-toggle-btn').forEach(btn => {
    btn.innerHTML = isLight ? moonIcon : sunIcon;
    btn.setAttribute('aria-label', isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro');
    btn.setAttribute('title', isLight ? 'Modo Oscuro' : 'Modo Claro');
  });
}

export function initBrandTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(THEME_STORAGE_KEY);
  } catch (_) {}

  const initialTheme = saved === 'light' || saved === 'dark' ? saved : 'dark';
  applyBrandTheme(initialTheme, false);

  // Inyectar botón de tema en .header-actions o .admin-top-bar si aún no existe
  const targets = document.querySelectorAll('.header-actions, .admin-top-bar > div:last-child');
  targets.forEach(container => {
    if (container.querySelector('.theme-toggle-btn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'theme-toggle-btn';
    btn.addEventListener('click', () => {
      const next = getActiveTheme() === 'light' ? 'dark' : 'light';
      applyBrandTheme(next, true);
    });
    container.prepend(btn);
  });

  updateThemeButtonsUI(initialTheme);
  window.futeaTheme = {
    get: getActiveTheme,
    set: applyBrandTheme,
    toggle: () => applyBrandTheme(getActiveTheme() === 'light' ? 'dark' : 'light', true)
  };
}
