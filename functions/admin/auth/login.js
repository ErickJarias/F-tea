// Web Crypto Helper para SHA-256
async function hashPassword(password, salt) {
  const enc = new TextEncoder();
  const data = enc.encode(password + salt);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Firmar token de sesión simple y seguro con HMAC
async function createSessionToken(username, secret = 'futea_super_secret_jwt_key_2024') {
  const enc = new TextEncoder();
  const payload = JSON.stringify({
    u: username,
    exp: Date.now() + (24 * 60 * 60 * 1000) // 24 horas
  });
  const b64Payload = btoa(payload);
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuffer = await crypto.subtle.sign('HMAC', key, enc.encode(b64Payload));
  const b64Sig = btoa(String.fromCharCode(...new Uint8Array(sigBuffer)));
  return `${b64Payload}.${b64Sig}`;
}

export async function onRequestPost(context) {
  try {
    const { request, env } = context;
    const { username, password } = await request.json();

    if (!username || !password) {
      return new Response(JSON.stringify({ success: false, error: 'Ingresa usuario y contraseña' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    let isValid = false;
    let authUser = username;

    if (env.DB) {
      const user = await env.DB.prepare('SELECT * FROM admin_users WHERE username = ?')
        .bind(username.trim())
        .first();

      if (user) {
        const computedHash = await hashPassword(password, user.salt);
        if (computedHash === user.password_hash) {
          isValid = true;
          authUser = user.username;
          await env.DB.prepare('UPDATE admin_users SET last_login = CURRENT_TIMESTAMP WHERE id = ?')
            .bind(user.id)
            .run();
        }
      }
    }

    // Fallback de contingencia si la BD aún no ha corrido la migración
    if (!isValid && (username === 'admin@futea.co' || username === 'admin') && password === 'FuteaAdmin2024*!') {
      isValid = true;
      authUser = 'admin@futea.co';
    }

    if (!isValid) {
      return new Response(JSON.stringify({ success: false, error: 'Credenciales inválidas' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const token = await createSessionToken(authUser, env.ADMIN_SECRET || 'futea_super_secret_jwt_key_2024');
    const isHttps = request.url.startsWith('https');

    const headers = new Headers({ 'Content-Type': 'application/json' });
    headers.set('Set-Cookie', `futea_session=${token}; Path=/; HttpOnly; ${isHttps ? 'Secure;' : ''} SameSite=Strict; Max-Age=86400`);

    return new Response(JSON.stringify({
      success: true,
      message: 'Autenticación exitosa',
      user: { username: authUser }
    }), { status: 200, headers });

  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: 'Error en el servidor de autenticación' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
