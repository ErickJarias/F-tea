export async function onRequestPost() {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  headers.set('Set-Cookie', 'futea_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0');
  return new Response(JSON.stringify({ success: true, message: 'Sesión cerrada correctamente' }), {
    status: 200,
    headers
  });
}
