function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  cookieHeader.split(';').forEach(c => {
    const [k, v] = c.trim().split('=');
    if (k && v) cookies[k] = decodeURIComponent(v);
  });
  return cookies;
}

async function verifyToken(token, secret = 'futea_super_secret_jwt_key_2024') {
  if (!token || !token.includes('.')) return false;
  const [b64Payload, b64Sig] = token.split('.');
  try {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const sigBytes = Uint8Array.from(atob(b64Sig), c => c.charCodeAt(0));
    const isValid = await crypto.subtle.verify('HMAC', key, sigBytes, enc.encode(b64Payload));
    if (!isValid) return false;

    const payload = JSON.parse(atob(b64Payload));
    if (payload.exp && Date.now() > payload.exp) return false;
    return true;
  } catch (e) {
    return false;
  }
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const attachNoIndex = (res) => {
    const cloned = new Response(res.body, res);
    cloned.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    return cloned;
  };

  // Rutas de autenticación permitidas sin sesión previa
  if (url.pathname.startsWith('/admin/auth/')) {
    return attachNoIndex(await context.next());
  }

  // Si es la página HTML de /admin o subrutas estáticas, permitir cargar la UI
  // ya que el cliente JS verifica /admin/auth/status y muestra el login si no está autenticado
  if (!url.pathname.includes('/admin/products') && 
      !url.pathname.includes('/admin/store') && 
      !url.pathname.includes('/admin/orders') && 
      !url.pathname.includes('/admin/posts') && 
      !url.pathname.includes('/admin/youtube') && 
      !url.pathname.includes('/admin/messages') && 
      !url.pathname.includes('/admin/applications') && 
      !url.pathname.includes('/admin/config')) {
    return attachNoIndex(await context.next());
  }

  const cookieHeader = context.request.headers.get('Cookie');
  const cookies = parseCookies(cookieHeader);
  const token = cookies['futea_session'];

  const isValid = await verifyToken(token, context.env.ADMIN_SECRET || 'futea_super_secret_jwt_key_2024');

  if (!isValid) {
    return Response.json(
      { success: false, error: 'No autorizado. Inicia sesión en /admin.' },
      { status: 401, headers: { 'X-Robots-Tag': 'noindex, nofollow, noarchive' } }
    );
  }

  return attachNoIndex(await context.next());
}
