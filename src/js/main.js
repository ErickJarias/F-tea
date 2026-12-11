/* ==========================================================================
   FÚTEA — JAVASCRIPT GLOBAL (REDISEÑO OFICIAL + UX ANIMATIONS + SCORE GESTOR)
   ========================================================================== */

import { initBrandTheme } from './brand-components.js';

export const FUTEA_CONFIG = {
  scoreUrl: 'https://futea-score.pages.dev/',
  gestorUrl: 'https://futea-score.pages.dev/',
  localGestorUrl: 'http://localhost:8788/',
  whatsappUrl: 'https://wa.me/573244996830'
};

document.addEventListener('DOMContentLoaded', () => {
  initBrandTheme();
  initViewTransitions();
  initNavbar();
  initToast();
  initShowcaseCarousel();
  initVideoModal();
  initScrollReveal();
  initSvgStrokeDraw();
  initCardSpotlight();
  initCardTilt3D();
  initMagneticButtons();
  initHeroCounters();
  initScoreSimulator();
  initScoreModal();
  initScrollVideoExpand();
  initScrollPlayBall();

  // Carga bajo demanda del motor balístico 2D y conmutador 3D WebGL
  if (document.getElementById('biomech-viewport')) {
    import('./biomech-lab.js')
      .then(({ initBiomechLab }) => {
        initBiomechLab();
      })
      .catch(err => console.warn('Biomech Lab Engine load:', err));

    initBiomechEngineSwitcher();
  }
});

// 0. View Transitions API Nativa (Cross-Document & Same-Document) + Conmutador 2D/3D
function initViewTransitions() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  window.withViewTransition = (updateCallback) => {
    if (document.startViewTransition && !prefersReduced) {
      return document.startViewTransition(updateCallback);
    }
    updateCallback();
    return null;
  };

  if ('onpagereveal' in window && !prefersReduced) {
    window.addEventListener('pagereveal', (e) => {
      if (e.viewTransition && window.navigation?.activation) {
        const fromUrl = window.navigation.activation.from?.url || '';
        const toUrl = window.navigation.activation.entry?.url || '';
        if (fromUrl && toUrl && fromUrl !== toUrl) {
          e.viewTransition.types?.add('page-nav');
        }
      }
    });
  }
}

function initBiomechEngineSwitcher() {
  const btn2D = document.getElementById('btn-engine-2d');
  const btn3D = document.getElementById('btn-engine-3d');
  const svgCanvas = document.getElementById('biomech-svg-canvas');
  const mount3D = document.getElementById('biomech-3d-mount');
  const loader = document.getElementById('webgl-wireframe-loader');
  const posSelector = document.getElementById('shot-pos-selector-group');

  if (!btn2D || !btn3D || !svgCanvas || !mount3D) return;

  let active3DInstance = null;

  btn3D.addEventListener('click', async () => {
    if (btn3D.classList.contains('active')) return;
    btn3D.classList.add('active');
    btn3D.setAttribute('aria-pressed', 'true');
    btn2D.classList.remove('active');
    btn2D.setAttribute('aria-pressed', 'false');

    if (posSelector) posSelector.style.display = 'none';
    if (loader) loader.classList.add('active');

    try {
      const { initBiomech3D } = await import('./biomech-3d.js');
      window.withViewTransition(() => {
        svgCanvas.style.display = 'none';
        mount3D.style.display = 'block';
      });
      if (active3DInstance) {
        active3DInstance.dispose();
      }
      active3DInstance = initBiomech3D(mount3D);
    } catch (err) {
      console.warn('Error loading 3D WebGL engine:', err);
    } finally {
      if (loader) loader.classList.remove('active');
    }
  });

  btn2D.addEventListener('click', () => {
    if (btn2D.classList.contains('active')) return;
    btn2D.classList.add('active');
    btn2D.setAttribute('aria-pressed', 'true');
    btn3D.classList.remove('active');
    btn3D.setAttribute('aria-pressed', 'false');

    if (active3DInstance) {
      active3DInstance.dispose();
      active3DInstance = null;
    }

    window.withViewTransition(() => {
      mount3D.style.display = 'none';
      svgCanvas.style.display = 'block';
      if (posSelector) posSelector.style.display = 'flex';
    });
  });
}

// 1. Control de Navegación, Menú Móvil y Navbar fija
function initNavbar() {
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.mobile-toggle');
  const menu = document.querySelector('.nav-menu');

  // Crear backdrop dinámico para mobile si no existe
  let backdrop = document.querySelector('.nav-backdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.className = 'nav-backdrop';
    document.body.appendChild(backdrop);
  }

  const closeMenu = () => {
    if (menu) menu.classList.remove('open');
    if (backdrop) backdrop.classList.remove('active');
    document.body.classList.remove('menu-open');
    if (toggle) {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.classList.remove('is-active');
    }
  };

  const openMenu = () => {
    if (menu) menu.classList.add('open');
    if (backdrop) backdrop.classList.add('active');
    document.body.classList.add('menu-open');
    if (toggle) {
      toggle.setAttribute('aria-expanded', 'true');
      toggle.classList.add('is-active');
    }
  };

  if (header) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 30) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    }, { passive: true });
  }

  if (toggle && menu) {
    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = menu.classList.contains('open');
      if (isOpen) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    backdrop.addEventListener('click', closeMenu);

    menu.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('open')) {
        closeMenu();
      }
    });
  }
}

// 2. Sistema Global de Animaciones UX: Scroll Reveal Escalonado (--delay) y Trazado SVG
function initScrollReveal() {
  const revealElements = document.querySelectorAll('.reveal, .reveal-on-scroll, .card-tech, .bento-box, .section-header, .showcase-section, .hero-metrics-bar, .pipeline-step-node');

  if (!('IntersectionObserver' in window)) {
    revealElements.forEach(el => el.classList.add('revealed'));
    return;
  }

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        obs.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.1,
    rootMargin: '0px 0px -30px 0px'
  });

  revealElements.forEach((el, index) => {
    if (!el.classList.contains('reveal') && !el.classList.contains('reveal-on-scroll')) {
      el.classList.add('reveal');
    }
    if (!el.style.getPropertyValue('--delay')) {
      const staggerMs = (index % 4) * 90;
      el.style.setProperty('--delay', `${staggerMs}ms`);
    }
    observer.observe(el);
  });
}

// 2.5. Animación de Trazado SVG Biomecánico (stroke-dashoffset) con IntersectionObserver
function initSvgStrokeDraw() {
  if (!('IntersectionObserver' in window)) return;

  const svgShapes = document.querySelectorAll(
    '.identity-pitch-watermark rect, .identity-pitch-watermark circle, .identity-pitch-watermark path, .identity-pitch-watermark line, .radar-polygon, .card-icon svg path'
  );

  if (svgShapes.length === 0) return;

  const svgObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('svg-drawn');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.18 });

  svgShapes.forEach((shape, idx) => {
    if (typeof shape.getTotalLength === 'function') {
      try {
        const length = Math.ceil(shape.getTotalLength());
        if (length > 0) {
          shape.style.setProperty('--path-length', `${length}`);
          shape.style.setProperty('--delay', `${(idx % 5) * 90}ms`);
          shape.classList.add('svg-draw-ready');
          svgObserver.observe(shape);
        }
      } catch (_) {
        // Ignorar elementos SVG que no soporten medición de trazo
      }
    }
  });
}

// 3. Efecto Spotlight Interactivo y Ángulo de Reflejo Láser en Tarjetas y Bento Boxes
function initCardSpotlight() {
  const cards = document.querySelectorAll('.card-tech, .bento-box');
  cards.forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const cx = rect.width * 0.5;
      const cy = rect.height * 0.5;
      const angleDeg = Math.atan2(y - cy, x - cx) * (180 / Math.PI) + 90;
      card.style.setProperty('--mouse-x', `${x.toFixed(1)}px`);
      card.style.setProperty('--mouse-y', `${y.toFixed(1)}px`);
      card.style.setProperty('--pointer-angle', `${angleDeg.toFixed(1)}deg`);
    }, { passive: true });
  });
}

// 4. Efecto 3D Tilt y Perspectiva Táctil en Tarjetas (solo transform acelerado por GPU)
function initCardTilt3D() {
  if (!window.matchMedia('(hover: hover)').matches) return;

  const cards = document.querySelectorAll('.card-tech, .bento-box');
  cards.forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const maxTilt = card.classList.contains('card-score-featured') ? 2.2 : 4.8;
      const rotateX = -((y - centerY) / centerY) * maxTilt;
      const rotateY = ((x - centerX) / centerX) * maxTilt;
      card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translate3d(0, -6px, 10px)`;
    }, { passive: true });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
}

// 5. Botones Magnéticos Interactivos (solo transform acelerado por GPU)
function initMagneticButtons() {
  if (!window.matchMedia('(hover: hover)').matches) return;

  const buttons = document.querySelectorAll('.hero-btn, .btn-gold, .btn-reel, .btn-outline, .btn-outline-gold');
  buttons.forEach(btn => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      btn.style.transform = `translate3d(${(x * 0.22).toFixed(1)}px, ${(y * 0.22).toFixed(1)}px, 0) scale3d(1.03, 1.03, 1)`;
    }, { passive: true });

    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });
}

// 6. Contadores y Telemetría Numérica Animada
function initHeroCounters() {
  const counterItems = document.querySelectorAll('.hero-metric-item .mono');
  if (counterItems.length === 0 || !('IntersectionObserver' in window)) return;

  let animated = false;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting && !animated) {
        animated = true;
        counterItems.forEach(item => {
          const text = item.textContent.trim();
          if (text.includes('%')) {
            const target = parseInt(text) || 100;
            let current = 0;
            const duration = 1200;
            const stepTime = 20;
            const steps = duration / stepTime;
            const increment = target / steps;
            const timer = setInterval(() => {
              current += increment;
              if (current >= target) {
                current = target;
                clearInterval(timer);
              }
              item.textContent = `${Math.round(current)}%`;
            }, stepTime);
          } else {
            // Efecto flash glitch en etiquetas de texto
            item.style.opacity = '0.3';
            setTimeout(() => { item.style.opacity = '1'; item.style.transition = 'opacity 0.5s ease'; }, 200);
          }
        });
      }
    });
  }, { threshold: 0.3 });

  const metricsBar = document.querySelector('.hero-metrics-bar');
  if (metricsBar) observer.observe(metricsBar);
}

// 7. Marcador Real Conectado a Fútea Score (con fallback elegante si el feed aún no está activo)
function initScoreSimulator() {
  const timerEl = document.querySelector('.score-timer');
  const pillEl = document.querySelector('.score-event-pill');
  const widgetEl = document.querySelector('.score-live-mini-widget');
  const pulseTagEl = document.querySelector('.score-pulse-tag');
  const matchRows = document.querySelectorAll('.score-match-row');
  const scoreDigits = document.querySelectorAll('.score-digits');
  if (!timerEl || !widgetEl) return;

  function renderRealMatch(match) {
    if (!match) return;
    const isLive = String(match.status || '').toLowerCase() === 'live';
    if (pulseTagEl) {
      const label = match.tournament_name
        ? `${match.tournament_name}${match.matchday ? ' • ' + match.matchday : ''}`
        : (isLive ? 'TORNEO OFICIAL EN VIVO' : 'ÚLTIMO RESULTADO OFICIAL');
      pulseTagEl.innerHTML = `<span class="pulse-dot"></span> ${label.toUpperCase()}`;
    }
    if (timerEl) {
      timerEl.textContent = isLive ? (match.minute ? `${match.minute}'` : 'EN VIVO') : 'FINAL';
    }
    if (matchRows[0]) {
      const nameSpan = matchRows[0].querySelector('span:first-child');
      if (nameSpan) nameSpan.textContent = match.home_team || 'Local';
    }
    if (matchRows[1]) {
      const nameSpan = matchRows[1].querySelector('span:first-child');
      if (nameSpan) nameSpan.textContent = match.away_team || 'Visitante';
    }
    if (scoreDigits[0]) scoreDigits[0].textContent = String(match.home_score ?? 0);
    if (scoreDigits[1]) scoreDigits[1].textContent = String(match.away_score ?? 0);
    if (pillEl) {
      pillEl.textContent = match.last_event || (isLive ? 'Partido en curso en Fútea Score' : 'Acta oficial verificada en Score');
    }
    if (match.match_url) {
      widgetEl.setAttribute('href', match.match_url);
    }
  }

  function startDemoFallback() {
    let currentMinute = 74;
    const events = [
      'Gol: Carlos M. (68\')',
      'Tiro de esquina: Tibú FC',
      'Tarjeta amarilla: Dorsal 8',
      'Asistencia: Andrés R. (68\')',
      'Disparo al travesaño (72\')',
      '¡GOLAZO! Tibú FC remata de volea'
    ];
    let eventIdx = 0;

    setInterval(() => {
      currentMinute++;
      if (currentMinute > 90) {
        currentMinute = 74;
        if (scoreDigits[0]) scoreDigits[0].textContent = '2';
        if (scoreDigits[1]) scoreDigits[1].textContent = '1';
      }
      timerEl.textContent = `${currentMinute}'`;

      if (currentMinute === 78 && widgetEl && scoreDigits[0]) {
        scoreDigits[0].textContent = '3';
        widgetEl.classList.add('goal-flash');
        if (pillEl) {
          pillEl.textContent = '¡GOL DE TIBÚ FC! (78\')';
          pillEl.style.color = 'var(--color-success)';
        }
        setTimeout(() => widgetEl.classList.remove('goal-flash'), 1200);
      } else if (currentMinute % 3 === 0 && pillEl) {
        eventIdx = (eventIdx + 1) % events.length;
        pillEl.style.opacity = '0';
        setTimeout(() => {
          pillEl.textContent = events[eventIdx];
          pillEl.style.opacity = '1';
          pillEl.style.transition = 'opacity 0.4s ease';
        }, 300);
      }
    }, 4000);
  }

  const scoreFeedUrl = `${FUTEA_CONFIG.scoreUrl.replace(/\/$/, '')}/api/public/feed`;
  fetch(scoreFeedUrl)
    .then(res => (res.ok ? res.json() : null))
    .then(json => {
      const payload = json?.data || json;
      const matches = Array.isArray(payload?.latest_matches) ? payload.latest_matches : [];
      if (matches.length === 0) {
        startDemoFallback();
        return;
      }

      let idx = 0;
      renderRealMatch(matches[idx]);
      if (matches.length > 1) {
        setInterval(() => {
          idx = (idx + 1) % Math.min(matches.length, 4);
          renderRealMatch(matches[idx]);
        }, 6500);
      }
    })
    .catch(() => {
      startDemoFallback();
    });
}

// 8. Redirección y Modal Gestor de Torneos FÚTEA SCORE
export function openGestorTorneos(mode = 'public') {
  let targetUrl = FUTEA_CONFIG.gestorUrl;
  if (mode === 'public') {
    targetUrl = FUTEA_CONFIG.scoreUrl;
  } else if (mode === 'local') {
    targetUrl = FUTEA_CONFIG.localGestorUrl;
  }

  if (mode === 'selector') {
    const modal = document.getElementById('score-redirect-modal');
    if (modal) {
      modal.style.display = 'flex';
      return;
    }
  }

  window.open(targetUrl, '_blank', 'noopener,noreferrer');
}

function initScoreModal() {
  window.openGestorTorneos = openGestorTorneos;

  const closeBtn = document.getElementById('close-score-modal-btn');
  const modal = document.getElementById('score-redirect-modal');
  if (closeBtn && modal) {
    closeBtn.addEventListener('click', () => {
      modal.style.display = 'none';
    });
  }
}

// 9. Sistema Global de Toasts / Notificaciones con Barra de Progreso
export function showToast(message, type = 'gold') {
  let toastContainer = document.querySelector('.toast-container');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container';
    toastContainer.style.cssText = 'position:fixed;bottom:2rem;right:2rem;z-index:9999;display:flex;flex-direction:column;gap:0.75rem;pointer-events:none;';
    document.body.appendChild(toastContainer);
  }

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.style.pointerEvents = 'auto';

  let iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="var(--color-gold, #B99A58)" stroke="none" style="flex-shrink:0;"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>';
  if (type === 'success') {
    iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--sport-green, #00e676)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polyline points="20 6 9 17 4 12"/></svg>';
  } else if (type === 'error') {
    iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--crimson-strike, #ff3366)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  }

  toast.innerHTML = `
    <span style="display:flex;align-items:center;">${iconSvg}</span>
    <span style="font-weight:600;font-size:0.92rem;color:var(--color-text-main);">${message}</span>
    <div class="toast-progress"></div>
  `;

  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(15px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function initToast() {
  window.showToast = showToast;
}

// 10. Modal Cinematográfico de Video Reel
function initVideoModal() {
  const modal = document.getElementById('video-modal');
  const player = document.getElementById('video-reel-player');

  window.openVideoModal = function() {
    if (!modal) return;
    modal.style.display = 'flex';
    if (player) {
      player.currentTime = 0;
      player.play().catch(() => {});
    }
  };

  window.closeVideoModal = function() {
    if (!modal) return;
    modal.style.display = 'none';
    if (player) {
      player.pause();
    }
  };

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && modal.style.display === 'flex') {
      window.closeVideoModal();
    }
  });
}

// 11. Carrusel Interactivo de Cobertura y Acción Deportiva
function initShowcaseCarousel() {
  const track = document.querySelector('.carousel-track');
  const slides = document.querySelectorAll('.carousel-slide');
  const dotsContainer = document.querySelector('.carousel-dots');
  const prevBtn = document.querySelector('.carousel-arrow.prev');
  const nextBtn = document.querySelector('.carousel-arrow.next');

  if (!track || slides.length === 0) return;

  let currentIndex = 0;
  let autoplayInterval = null;

  if (dotsContainer) {
    dotsContainer.innerHTML = '';
    slides.forEach((_, idx) => {
      const dot = document.createElement('div');
      dot.className = `carousel-dot ${idx === 0 ? 'active' : ''}`;
      dot.addEventListener('click', () => goToSlide(idx));
      dotsContainer.appendChild(dot);
    });
  }

  function updateDots() {
    const dots = document.querySelectorAll('.carousel-dot');
    dots.forEach((dot, idx) => {
      dot.classList.toggle('active', idx === currentIndex);
    });
  }

  function goToSlide(index) {
    currentIndex = (index + slides.length) % slides.length;
    track.style.transform = `translateX(-${currentIndex * 100}%)`;
    updateDots();
  }

  function nextSlide() {
    goToSlide(currentIndex + 1);
  }

  function prevSlide() {
    goToSlide(currentIndex - 1);
  }

  if (nextBtn) nextBtn.addEventListener('click', nextSlide);
  if (prevBtn) prevBtn.addEventListener('click', prevSlide);

  function startAutoplay() {
    stopAutoplay();
    autoplayInterval = setInterval(nextSlide, 5000);
  }

  function stopAutoplay() {
    if (autoplayInterval) clearInterval(autoplayInterval);
  }

  const container = document.querySelector('.carousel-track-container');
  if (container) {
    container.addEventListener('mouseenter', stopAutoplay);
    container.addEventListener('mouseleave', startAutoplay);

    let touchStartX = 0;
    container.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
      stopAutoplay();
    }, { passive: true });

    container.addEventListener('touchend', (e) => {
      const touchEndX = e.changedTouches[0].screenX;
      const diff = touchStartX - touchEndX;
      if (Math.abs(diff) > 40) {
        if (diff > 0) nextSlide();
        else prevSlide();
      }
      startAutoplay();
    }, { passive: true });
  }

  startAutoplay();
}
// 12. El Laboratorio Balístico y Cinemático es administrado por ./biomech-lab.js

// 13. Experiencia Visual Tendencia: Video Expandible por Scroll (Apple / Modern Web Trend)
function initScrollVideoExpand() {
  const section = document.getElementById('video-trend-experience');
  const card = document.getElementById('scroll-expand-card');
  const title = document.getElementById('scroll-expand-title');
  const video = document.getElementById('scroll-expand-video');
  const muteBtn = document.getElementById('scroll-expand-mute-btn');
  const iconMuted = document.getElementById('scroll-audio-icon-muted');
  const iconUnmuted = document.getElementById('scroll-audio-icon-unmuted');
  const audioText = document.getElementById('scroll-audio-text');

  // Control interactivo de audio
  if (muteBtn && video) {
    muteBtn.addEventListener('click', (e) => {
      e.preventDefault();
      video.muted = !video.muted;
      if (video.muted) {
        if (iconMuted) iconMuted.style.display = 'block';
        if (iconUnmuted) iconUnmuted.style.display = 'none';
        if (audioText) audioText.textContent = 'Audio';
        muteBtn.style.background = 'rgba(var(--ink-rgb), 0.15)';
        muteBtn.style.color = '#FFFFFF';
      } else {
        if (iconMuted) iconMuted.style.display = 'none';
        if (iconUnmuted) iconUnmuted.style.display = 'block';
        if (audioText) audioText.textContent = 'Sonido ON';
        muteBtn.style.background = 'var(--tech-cyan)';
        muteBtn.style.color = '#030508';
        video.play().catch(() => {});
      }
    });
  }

  // Spotlight video en /contenido/
  const spotlightVideo = document.getElementById('spotlight-player-box');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Fijar dimensiones base una sola vez fuera del loop (evita animar width/maxWidth)
  if (card) {
    card.style.width = '96vw';
    card.style.maxWidth = '1360px';
    card.style.willChange = 'transform, opacity';
  }

  if (prefersReducedMotion) return;

  let isSectionVisible = true;
  if ('IntersectionObserver' in window && (section || spotlightVideo)) {
    const scrollVisObserver = new IntersectionObserver((entries) => {
      isSectionVisible = entries.some(entry => entry.isIntersecting);
    }, { rootMargin: '200px 0px' });
    if (section) scrollVisObserver.observe(section);
    if (spotlightVideo) scrollVisObserver.observe(spotlightVideo);
  }

  let ticking = false;
  function onScroll() {
    if (!isSectionVisible) return;
    if (!ticking) {
      window.requestAnimationFrame(() => {
        const windowHeight = window.innerHeight;

        // 1. Experiencia de Video Expandible 100% GPU (únicamente transform y opacity)
        if (section && card) {
          const rect = section.getBoundingClientRect();
          const totalScrollable = rect.height - windowHeight;

          if (totalScrollable > 0) {
            let progress = -rect.top / totalScrollable;
            progress = Math.max(0, Math.min(1, progress));

            // Título se desvanece al expandirse el video usando opacity + translate3d
            if (title) {
              const titleOpacity = Math.max(0, 1 - (progress / 0.35));
              const titleY = -progress * 35;
              title.style.opacity = titleOpacity.toFixed(2);
              title.style.transform = `translate3d(0, ${titleY.toFixed(1)}px, 0)`;
            }

            // Escala progresiva en compositor (0.74 -> 1.0 en desktop, 0.88 -> 1.0 en móvil)
            const isMobile = window.innerWidth <= 768;
            const startScale = isMobile ? 0.88 : 0.74;
            const currentScale = startScale + (1 - startScale) * progress;
            const currentOpacity = 0.88 + 0.12 * progress;

            card.style.transform = `scale3d(${currentScale.toFixed(3)}, ${currentScale.toFixed(3)}, 1)`;
            card.style.opacity = currentOpacity.toFixed(2);
          }
        }

        // 2. Video Spotlight en /contenido/ (únicamente transform scale3d)
        if (spotlightVideo) {
          const rect = spotlightVideo.getBoundingClientRect();
          const videoCenter = rect.top + rect.height / 2;
          const screenCenter = windowHeight / 2;
          const distFromCenter = Math.abs(videoCenter - screenCenter);
          const maxDist = windowHeight * 0.8;

          let proximity = 1 - Math.min(distFromCenter / maxDist, 1);
          proximity = Math.max(0, proximity);

          const spotScale = 0.96 + proximity * 0.06;
          spotlightVideo.style.transform = `scale3d(${spotScale.toFixed(3)}, ${spotScale.toFixed(3)}, 1)`;
        }

        ticking = false;
      });
      ticking = true;
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();
}

// 14. Experiencia Espacial 3D Integral: Viaje de Cámara por el Estadio + Profundidad Z en Secciones
function initScrollPlayBall() {
  const webglCanvas = document.getElementById('scroll-play-webgl-canvas');
  if (webglCanvas) {
    let stadiumLoaded = false;
    let stadiumInstance = null;

    const loadStadium3D = () => {
      if (stadiumLoaded) return;
      stadiumLoaded = true;
      window.removeEventListener('scroll', loadStadium3D);
      window.removeEventListener('pointermove', loadStadium3D);
      import('./scroll-ball-3d.js')
        .then(({ initScrollBall3D }) => {
          stadiumInstance = initScrollBall3D();
        })
        .catch(err => console.warn('Stadium 3D Engine load:', err));
    };

    // Cargar la cancha 3D inmediatamente tras el primer pintado (ahora es protagonista del Hero)
    window.requestAnimationFrame(() => {
      window.setTimeout(loadStadium3D, 40);
    });

    // Limpieza WebGL al abandonar la página (SKILL 2)
    window.addEventListener('pagehide', () => {
      if (stadiumInstance && typeof stadiumInstance.dispose === 'function') {
        stadiumInstance.dispose();
        stadiumInstance = null;
      }
    });
  }

  const chapters = Array.from(document.querySelectorAll('.spatial-chapter'));
  const kineticHeaders = Array.from(document.querySelectorAll('.section-header, .futea-kinetic-marquee'));
  if (chapters.length === 0 && kineticHeaders.length === 0) return;

  let lastScrollY = window.scrollY;
  let velocity = 0;
  let rafId = null;

  function updateSpatialScene() {
    velocity *= 0.86;
    if (Math.abs(velocity) < 0.04) {
      velocity = 0;
    }

    const vh = window.innerHeight;

    // 1. Navegación en Profundidad Z (Concepto B) sincronizada con la Cámara 3D del Estadio
    chapters.forEach(sec => {
      const inner = sec.querySelector('.container');
      if (!inner) return;

      const rect = sec.getBoundingClientRect();
      // Si la sección está completamente fuera de pantalla, no recalcular estilo
      if (rect.bottom < -120 || rect.top > vh + 120) return;

      let zDepth = 0;
      let rotX = 0;
      let scale = 1;
      let opacity = 1;

      if (rect.top > vh * 0.48) {
        // Sección entrando desde el fondo del estadio (Eje Z negativo -> 0)
        const enterRatio = Math.min(1, (rect.top - vh * 0.48) / (vh * 0.52));
        zDepth = -95 * enterRatio;
        rotX = 7.5 * enterRatio;
        scale = 1 - 0.06 * enterRatio;
        opacity = 1 - 0.42 * enterRatio;
      } else if (rect.bottom < vh * 0.52) {
        // Sección saliendo mientras la cámara avanza hacia adelante
        const exitRatio = Math.min(1, (vh * 0.52 - rect.bottom) / (vh * 0.52));
        zDepth = -55 * exitRatio;
        rotX = -5 * exitRatio;
        scale = 1 - 0.04 * exitRatio;
        opacity = 1 - 0.35 * exitRatio;
      }

      inner.style.transform = `translate3d(0, 0, ${zDepth.toFixed(1)}px) rotateX(${rotX.toFixed(2)}deg) scale3d(${scale.toFixed(3)}, ${scale.toFixed(3)}, 1)`;
      inner.style.opacity = opacity.toFixed(2);
    });

    // 2. Física elástica de velocidad de scroll en encabezados y cinta cinética
    const skewDeg = Math.max(-2.0, Math.min(2.0, velocity * 0.06));
    const shiftY = Math.max(-7, Math.min(7, velocity * -0.16));

    kineticHeaders.forEach(el => {
      if (velocity === 0) {
        el.style.transform = '';
      } else {
        el.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0) skewY(${skewDeg.toFixed(2)}deg)`;
      }
    });

    if (velocity !== 0) {
      rafId = window.requestAnimationFrame(updateSpatialScene);
    } else {
      rafId = null;
    }
  }

  function onScrollOrResize() {
    const dy = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;
    velocity += dy * 0.35;
    velocity = Math.max(-35, Math.min(35, velocity));
    if (!rafId) {
      rafId = window.requestAnimationFrame(updateSpatialScene);
    }
  }

  window.addEventListener('scroll', onScrollOrResize, { passive: true });
  window.addEventListener('resize', onScrollOrResize, { passive: true });
  onScrollOrResize();
}





