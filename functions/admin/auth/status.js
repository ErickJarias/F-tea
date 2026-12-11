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
  if (!token || !token.includes('.')) return null;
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
    if (!isValid) return null;

    const payload = JSON.parse(atob(b64Payload));
    if (payload.exp && Date.now() > payload.exp) return null; // Expirado
    return payload;
  } catch (e) {
    return null;
  }
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const cookieHeader = request.headers.get('Cookie');
  const cookies = parseCookies(cookieHeader);
  const token = cookies['futea_session'];

  const verified = await verifyToken(token, env.ADMIN_SECRET || 'futea_super_secret_jwt_key_2024');

  if (!verified) {
    return new Response(JSON.stringify({ authenticated: false }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  return new Response(JSON.stringify({
    authenticated: true,
    user: { username: verified.u }
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}
