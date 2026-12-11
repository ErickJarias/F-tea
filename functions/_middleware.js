export async function onRequest(context) {
  const response = await context.next();
  const url = new URL(context.request.url);

  // Headers de seguridad HTTP recomendados
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  // Estrategia de caché diferenciada para documentos HTML:
  // - /admin/ siempre sin caché persistente
  // - Páginas públicas con caché breve en Cloudflare Edge + revalidación en segundo plano
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('text/html')) {
    if (url.pathname.startsWith('/admin')) {
      response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      response.headers.set('Pragma', 'no-cache');
      response.headers.set('Expires', '0');
    } else if (response.status === 200) {
      response.headers.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
    } else {
      response.headers.set('Cache-Control', 'no-store, max-age=0');
    }
  }

  return response;
}
