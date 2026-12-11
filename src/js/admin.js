/* ==========================================================================
   FÚTEA — ADMIN PANEL CLIENT LOGIC
   ========================================================================== */

import { initBrandTheme } from './brand-components.js';

let currentUser = null;
let products = [];
let posts = [];
let messages = [];
let applications = [];
let youtubeSources = [];

document.addEventListener('DOMContentLoaded', () => {
  initBrandTheme();
  checkAuth();
  initTabs();
});

// 1. Verificación de Autenticación
async function checkAuth() {
  try {
    const res = await fetch('/admin/auth/status');
    const data = await res.json();
    if (data.authenticated) {
      currentUser = data.user;
      showDashboard();
    } else {
      showLogin();
    }
  } catch (err) {
    showLogin();
  }
}

function showLogin() {
  document.getElementById('login-view').style.display = 'flex';
  document.getElementById('dashboard-view').style.display = 'none';
}

function showDashboard() {
  document.getElementById('login-view').style.display = 'none';
  document.getElementById('dashboard-view').style.display = 'flex';
  if (currentUser) {
    document.getElementById('admin-user-display').textContent = currentUser.username;
  }
  loadAllData();
}

// 2. Login
window.handleLogin = async function(e) {
  e.preventDefault();
  const btn = document.getElementById('login-submit-btn');
  const errorEl = document.getElementById('login-error');
  btn.disabled = true;
  btn.textContent = 'Verificando...';
  errorEl.style.display = 'none';

  const username = document.getElementById('login-username').value;
  const password = document.getElementById('login-password').value;

  try {
    const res = await fetch('/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();

    if (data.success) {
      currentUser = data.user;
      showDashboard();
    } else {
      errorEl.textContent = data.error || 'Credenciales inválidas.';
      errorEl.style.display = 'block';
    }
  } catch (err) {
    errorEl.textContent = 'Error de conexión con el servidor.';
    errorEl.style.display = 'block';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span>Iniciar Sesión Segura</span> <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
  }
};

// 3. Logout
window.handleLogout = async function() {
  try {
    await fetch('/admin/auth/logout', { method: 'POST' });
  } catch (e) {}
  currentUser = null;
  showLogin();
};

// 4. Gestión de Pestañas
function initTabs() {
  document.querySelectorAll('.admin-nav-item').forEach(item => {
    item.addEventListener('click', () => {
      const tab = item.getAttribute('data-tab');
      switchTab(tab);
    });
  });
}

window.switchTab = function(tabName) {
  document.querySelectorAll('.admin-nav-item').forEach(i => {
    i.classList.toggle('active', i.getAttribute('data-tab') === tabName);
  });

  document.querySelectorAll('.admin-section').forEach(sec => {
    sec.style.display = sec.id === `tab-${tabName}` ? 'block' : 'none';
  });

  const heading = document.getElementById('tab-heading');
  const subheading = document.getElementById('tab-subheading');

  const titles = {
    resumen: ['Resumen General', 'Métricas de actividad en el ecosistema.'],
    productos: ['Inventario de Tienda', 'Productos oficiales y existencias.'],
    contenido: ['Gestión de Contenido', 'Artículos, notas de prensa y videos.'],
    youtube: ['YouTube & Goles Automáticos', 'Conecta playlists de @futealab para alimentar /contenido/ sin esfuerzo.'],
    mensajes: ['Mensajes Comerciales', 'Consultas de organizadores y marcas.'],
    postulaciones: ['Talento & Postulaciones', 'Hojas de vida de postulantes.'],
    configuracion: ['Configuración Global', 'Parámetros del sitio web y WhatsApp.']
  };

  if (titles[tabName]) {
    heading.textContent = titles[tabName][0];
    subheading.textContent = titles[tabName][1];
  }
};

// 5. Carga de Datos desde D1
async function loadAllData() {
  loadProducts();
  loadPosts();
  loadMessages();
  loadApplications();
  loadConfig();
  loadYoutubeSources();
}

async function loadConfig() {
  try {
    const res = await fetch('/admin/config/');
    const data = await res.json();
    if (data.success && data.config) {
      if (data.config.whatsapp_number && document.getElementById('config-whatsapp')) {
        document.getElementById('config-whatsapp').value = data.config.whatsapp_number;
      }
      if (data.config.contact_email && document.getElementById('config-email')) {
        document.getElementById('config-email').value = data.config.contact_email;
      }
      if (data.config.instagram_url && document.getElementById('config-instagram')) {
        document.getElementById('config-instagram').value = data.config.instagram_url;
      }
      if (data.config.youtube_url && document.getElementById('config-youtube')) {
        document.getElementById('config-youtube').value = data.config.youtube_url;
      }
    }
  } catch (e) {}
}

async function loadProducts() {
  try {
    const res = await fetch('/admin/products/');
    const data = await res.json();
    products = data.products || [];
    renderProducts();
    document.getElementById('stat-products').textContent = products.length;
  } catch (e) {}
}

function renderProducts() {
  const tbody = document.getElementById('products-table-body');
  if (!tbody) return;

  if (products.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:2rem;">No hay productos registrados.</td></tr>';
    return;
  }

  tbody.innerHTML = products.map(p => `
    <tr>
      <td style="display:flex;align-items:center;gap:0.75rem;">
        <img src="${p.image_url || '/assets/products/jersey-pro-futea.webp'}" alt="${p.name}" style="width:38px;height:38px;border-radius:4px;object-fit:cover;background:#141722;border:1px solid rgba(255,255,255,0.1);">
        <div>
          <span style="font-weight:700;color:var(--color-text-main);display:block;">${p.name}</span>
          <span style="font-size:0.75rem;color:var(--color-text-muted);">${p.slug || ''}</span>
        </div>
      </td>
      <td><span class="badge" style="background:var(--interactive-secondary-bg);color:var(--color-text-main);">${p.category}</span></td>
      <td class="mono" style="color:var(--color-primary);font-weight:700;">$${Number(p.price).toLocaleString('es-CO')}</td>
      <td>${p.is_featured ? '<span class="badge badge-gold">Sí</span>' : 'No'}</td>
      <td>${p.is_available ? '<span class="badge badge-live">Disponible</span>' : '<span class="badge" style="background:#333;color:#888;">Agotado</span>'}</td>
      <td>
        <div style="display:flex;gap:0.4rem;align-items:center;">
          <button onclick="openEditProductModal(${p.id})" style="color:var(--color-primary);font-size:0.8rem;padding:0.25rem 0.5rem;border:1px solid rgba(var(--ink-rgb), 0.3);border-radius:4px;background:rgba(var(--ink-rgb), 0.06);cursor:pointer;font-weight:600;">Editar</button>
          <button onclick="deleteProduct(${p.id})" style="color:var(--color-error);font-size:0.8rem;padding:0.25rem 0.5rem;border:1px solid rgba(239,68,68,0.3);border-radius:4px;background:rgba(239,68,68,0.06);cursor:pointer;">Eliminar</button>
        </div>
      </td>
    </tr>
  `).join('');
}

async function loadPosts() {
  try {
    const res = await fetch('/admin/posts/');
    const data = await res.json();
    posts = data.posts || [];
    renderPosts();
    document.getElementById('stat-posts').textContent = posts.length;
  } catch (e) {}
}

function renderPosts() {
  const tbody = document.getElementById('posts-table-body');
  if (!tbody) return;

  if (posts.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:2rem;">No hay publicaciones registradas.</td></tr>';
    return;
  }

  tbody.innerHTML = posts.map(p => `
    <tr>
      <td style="font-weight:700;color:var(--color-text-main);">${p.title}</td>
      <td><span class="badge badge-gold">${p.category}</span></td>
      <td>${new Date(p.published_at || p.created_at).toLocaleDateString('es-CO')}</td>
      <td>${p.is_published ? '<span class="badge badge-live">Publicado</span>' : '<span class="badge badge-dev">Borrador</span>'}</td>
      <td>
        <button onclick="deletePost(${p.id})" style="color:var(--color-error);font-size:0.85rem;padding:0.25rem 0.5rem;border:1px solid rgba(239,68,68,0.3);border-radius:4px;">Eliminar</button>
      </td>
    </tr>
  `).join('');
}

async function loadMessages() {
  try {
    const res = await fetch('/admin/messages/');
    const data = await res.json();
    messages = data.messages || [];
    renderMessages();
    const unread = messages.filter(m => m.status === 'nuevo').length;
    document.getElementById('stat-messages').textContent = unread;
    document.getElementById('unread-messages-count').textContent = unread;
  } catch (e) {}
}

function renderMessages() {
  const tbody = document.getElementById('messages-table-body');
  if (!tbody) return;

  if (messages.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:2rem;">No hay mensajes recibidos aún.</td></tr>';
    return;
  }

  tbody.innerHTML = messages.map(m => `
    <tr>
      <td style="font-size:0.8rem;">${new Date(m.created_at).toLocaleDateString('es-CO')}</td>
      <td><span class="badge ${m.type==='patrocinio'?'badge-gold':'badge-dev'}">${m.type}</span></td>
      <td style="font-weight:700;color:var(--color-text-main);">${m.name}</td>
      <td>${m.email}<br><span style="font-size:0.8rem;color:var(--color-text-muted);">${m.phone || ''}</span></td>
      <td style="max-width:280px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${m.message}</td>
      <td><span class="badge ${m.status==='nuevo'?'badge-gold':'badge-live'}">${m.status}</span></td>
      <td>
        ${m.status === 'nuevo' ? `<button onclick="updateMessageStatus(${m.id}, 'respondido')" class="btn btn-outline btn-sm">Marcar Respondido</button>` : '<span style="color:var(--sport-green);display:inline-flex;align-items:center;" title="Respondido"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>'}
      </td>
    </tr>
  `).join('');
}

async function loadApplications() {
  try {
    const res = await fetch('/admin/applications/');
    const data = await res.json();
    applications = data.applications || [];
    renderApplications();
    document.getElementById('stat-applications').textContent = applications.length;
  } catch (e) {}
}

function renderApplications() {
  const tbody = document.getElementById('applications-table-body');
  if (!tbody) return;

  if (applications.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:2rem;">No hay postulaciones de talento registradas.</td></tr>';
    return;
  }

  tbody.innerHTML = applications.map(a => `
    <tr>
      <td style="font-size:0.8rem;">${new Date(a.created_at).toLocaleDateString('es-CO')}</td>
      <td style="font-weight:700;color:var(--color-text-main);">${a.name}</td>
      <td><span class="badge badge-gold">${a.area}</span></td>
      <td>${a.email}<br><span style="font-size:0.8rem;color:var(--color-text-muted);">${a.phone}</span></td>
      <td>
        ${a.cv_r2_key ? `<a href="/${a.cv_r2_key}" target="_blank" class="btn btn-outline-gold btn-sm" style="display:inline-flex;align-items:center;gap:0.35rem;"><span>Ver CV</span><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></a>` : (a.portfolio_url ? `<a href="${a.portfolio_url}" target="_blank" class="btn btn-outline btn-sm" style="display:inline-flex;align-items:center;gap:0.35rem;"><span>Portafolio</span><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg></a>` : 'No adjunto')}
      </td>
      <td><span class="badge badge-live">${a.status}</span></td>
    </tr>
  `).join('');
}

// 6. Modal y Acciones de Creación / Edición
window.openNewProductModal = function() {
  document.getElementById('modal-product-title').textContent = 'Agregar Producto';
  document.getElementById('modal-product-submit').textContent = 'Crear Producto';
  document.getElementById('product-form').reset();
  document.getElementById('prod-id').value = '';
  document.getElementById('prod-image').value = '/assets/products/jersey-pro-futea.webp';
  document.getElementById('prod-available').checked = true;
  document.getElementById('prod-featured').checked = false;
  document.getElementById('modal-product').style.display = 'flex';
};

window.openEditProductModal = function(id) {
  const p = products.find(prod => String(prod.id) === String(id));
  if (!p) return;
  document.getElementById('modal-product-title').textContent = 'Editar Producto #' + p.id;
  document.getElementById('modal-product-submit').textContent = 'Guardar Cambios';
  document.getElementById('prod-id').value = p.id;
  document.getElementById('prod-name').value = p.name || '';
  document.getElementById('prod-price').value = p.price || '';
  document.getElementById('prod-category').value = p.category || 'Indumentaria';
  document.getElementById('prod-image').value = p.image_url || '';
  document.getElementById('prod-desc').value = p.description || '';
  document.getElementById('prod-featured').checked = Boolean(p.is_featured);
  document.getElementById('prod-available').checked = Boolean(p.is_available);
  document.getElementById('modal-product').style.display = 'flex';
};

window.closeProductModal = function() {
  document.getElementById('modal-product').style.display = 'none';
};

window.handleProductSubmit = async function(e) {
  e.preventDefault();
  const id = document.getElementById('prod-id').value;
  const isEditing = Boolean(id);

  const payload = {
    name: document.getElementById('prod-name').value.trim(),
    price: parseFloat(document.getElementById('prod-price').value) || 0,
    category: document.getElementById('prod-category').value,
    image_url: document.getElementById('prod-image').value.trim() || '/assets/products/jersey-pro-futea.webp',
    description: document.getElementById('prod-desc').value.trim(),
    is_featured: document.getElementById('prod-featured').checked,
    is_available: document.getElementById('prod-available').checked
  };

  if (isEditing) {
    payload.id = parseInt(id, 10);
  }

  const submitBtn = document.getElementById('modal-product-submit');
  const originalText = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.textContent = 'Guardando...';

  try {
    const res = await fetch('/admin/products/', {
      method: isEditing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (res.ok && result.success) {
      closeProductModal();
      document.getElementById('product-form').reset();
      loadProducts();
    } else {
      alert(result.error || 'Error al guardar el producto.');
    }
  } catch (err) {
    alert('Error de conexión al procesar el producto.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
  }
};
window.handleCreateProduct = window.handleProductSubmit;

window.deleteProduct = async function(id) {
  if (!confirm('¿Seguro que deseas eliminar este producto?')) return;
  try {
    await fetch(`/admin/products/?id=${id}`, { method: 'DELETE' });
    loadProducts();
  } catch (e) {}
};

window.openNewPostModal = () => document.getElementById('modal-post').style.display = 'flex';
window.closePostModal = () => document.getElementById('modal-post').style.display = 'none';

window.handleCreatePost = async function(e) {
  e.preventDefault();
  const payload = {
    title: document.getElementById('post-title').value,
    category: document.getElementById('post-category').value,
    excerpt: document.getElementById('post-excerpt').value,
    content: document.getElementById('post-content').value,
    is_published: 1
  };

  try {
    const res = await fetch('/admin/posts/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      closePostModal();
      document.getElementById('post-form').reset();
      loadPosts();
    }
  } catch (err) {}
};

window.deletePost = async function(id) {
  if (!confirm('¿Seguro que deseas eliminar esta publicación?')) return;
  try {
    await fetch(`/admin/posts/?id=${id}`, { method: 'DELETE' });
    loadPosts();
  } catch (e) {}
};

window.updateMessageStatus = async function(id, status) {
  try {
    await fetch('/admin/messages/', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status })
    });
    loadMessages();
  } catch (e) {}
};

window.handleSaveConfig = async function(e) {
  e.preventDefault();
  const payload = {
    whatsapp_number: document.getElementById('config-whatsapp').value,
    contact_email: document.getElementById('config-email').value,
    instagram_url: document.getElementById('config-instagram').value,
    youtube_url: document.getElementById('config-youtube').value
  };

  try {
    const res = await fetch('/admin/config/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      alert('Configuración guardada correctamente');
    }
  } catch (e) {}
};

// 7. Gestión de Playlists y Canales de YouTube (Fase 1: Goles Automáticos)
async function loadYoutubeSources() {
  try {
    const res = await fetch('/admin/youtube/');
    const data = await res.json();
    if (!data.success) return;

    youtubeSources = data.data?.sources || [];
    const totalVideos = data.data?.totalVideos || 0;
    const totalGoals = data.data?.totalGoals || 0;

    const badgeEl = document.getElementById('youtube-goals-count');
    if (badgeEl) badgeEl.textContent = totalGoals;
    const archivedEl = document.getElementById('yt-total-archived');
    if (archivedEl) archivedEl.textContent = totalVideos;

    renderYoutubeSources();
  } catch (e) {}
}

function renderYoutubeSources() {
  const tbody = document.getElementById('youtube-sources-table-body');
  if (!tbody) return;

  if (youtubeSources.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center;padding:2.25rem;color:var(--color-text-muted);">
          Aún no has conectado ninguna playlist de YouTube.<br>
          <span style="font-size:0.82rem;">Haz clic en <strong>"+ Conectar Playlist / Canal"</strong> y pega el link de tu playlist de goles en <strong>@futealab</strong>.</span>
        </td>
      </tr>
    `;
    return;
  }

  const catLabels = {
    gol: 'Goles / Shorts',
    partido: 'Partidos 16:9',
    academy: 'Fútea Academy'
  };

  tbody.innerHTML = youtubeSources.map(s => `
    <tr>
      <td>
        <span style="font-weight:700;color:var(--color-text-main);display:block;">${s.name}</span>
        <a href="${s.source_url}" target="_blank" rel="noopener noreferrer" style="font-size:0.75rem;color:var(--tech-cyan);">${s.youtube_id} ↗</a>
      </td>
      <td><span class="badge badge-gold">${s.tournament_name}</span></td>
      <td><span class="badge badge-subtle">${catLabels[s.category] || s.category}</span></td>
      <td class="mono" style="color:var(--sport-green);font-weight:700;">${s.video_count || 0}</td>
      <td style="font-size:0.78rem;color:var(--color-text-muted);">
        ${s.last_synced_at ? new Date(s.last_synced_at.includes('T') ? s.last_synced_at : s.last_synced_at + 'Z').toLocaleString('es-CO') : 'Pendiente'}
      </td>
      <td>
        ${s.is_active ? '<span class="badge badge-live">Activa</span>' : '<span class="badge" style="background:#333;color:#888;">Pausada</span>'}
      </td>
      <td>
        <div style="display:flex;gap:0.4rem;align-items:center;">
          <button onclick="toggleYoutubeSource(${s.id}, ${s.is_active ? 0 : 1})" style="color:var(--color-primary);font-size:0.78rem;padding:0.25rem 0.5rem;border:1px solid rgba(var(--ink-rgb), 0.3);border-radius:4px;background:rgba(var(--ink-rgb), 0.06);cursor:pointer;">
            ${s.is_active ? 'Pausar' : 'Activar'}
          </button>
          <button onclick="deleteYoutubeSource(${s.id})" style="color:var(--color-error);font-size:0.78rem;padding:0.25rem 0.5rem;border:1px solid rgba(239,68,68,0.3);border-radius:4px;background:rgba(239,68,68,0.06);cursor:pointer;">
            Eliminar
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

window.openNewYoutubeModal = function() {
  const form = document.getElementById('youtube-source-form');
  if (form) form.reset();
  const modal = document.getElementById('modal-youtube');
  if (modal) modal.style.display = 'flex';
};

window.closeYoutubeModal = function() {
  const modal = document.getElementById('modal-youtube');
  if (modal) modal.style.display = 'none';
};

window.handleCreateYoutubeSource = async function(e) {
  e.preventDefault();
  const btn = document.getElementById('yt-submit-btn');
  const origText = btn ? btn.textContent : 'Guardar';
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Resolviendo enlace y sincronizando...';
  }

  const payload = {
    name: document.getElementById('yt-name').value.trim(),
    source_url: document.getElementById('yt-url').value.trim(),
    tournament_name: document.getElementById('yt-tournament').value.trim(),
    category: document.getElementById('yt-category').value
  };

  try {
    const res = await fetch('/admin/youtube/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await res.json();

    if (res.ok && result.success) {
      closeYoutubeModal();
      await loadYoutubeSources();
      const synced = result.data?.sync?.syncedCount ?? 0;
      alert(`¡Playlist conectada! Se sincronizaron ${synced} clips en Cloudflare D1.`);
    } else {
      alert(result.error || 'No se pudo conectar la playlist de YouTube.');
    }
  } catch (err) {
    alert('Error de conexión al registrar la fuente de YouTube.');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = origText;
    }
  }
};

window.handleSyncYoutubeNow = async function() {
  const btn = document.getElementById('btn-sync-youtube');
  const origText = btn ? btn.textContent : '↻ Sincronizar Ahora';
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Sincronizando...';
  }

  try {
    const res = await fetch('/admin/youtube/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'sync' })
    });
    const result = await res.json();
    if (res.ok && result.success) {
      await loadYoutubeSources();
      const count = result.data?.syncedSources ?? 0;
      alert(`Sincronización completa (${count} lista(s) actualizada(s)).`);
    } else {
      alert(result.error || 'Error al sincronizar.');
    }
  } catch (err) {
    alert('Error de red al sincronizar YouTube.');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = origText;
    }
  }
};

window.toggleYoutubeSource = async function(id, nextState) {
  try {
    await fetch('/admin/youtube/', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, is_active: Boolean(nextState) })
    });
    loadYoutubeSources();
  } catch (e) {}
};

window.deleteYoutubeSource = async function(id) {
  if (!confirm('¿Eliminar esta playlist conectada? (Los clips ya archivados pueden mantenerse o borrarse)')) return;
  const purge = confirm('¿También deseas eliminar del archivo web los clips sincronizados desde esta lista?');
  try {
    await fetch(`/admin/youtube/?id=${id}&purgeVideos=${purge ? '1' : '0'}`, { method: 'DELETE' });
    loadYoutubeSources();
  } catch (e) {}
};
