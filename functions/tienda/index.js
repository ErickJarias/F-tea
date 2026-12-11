/* Redirección permanente 301 de la ruta heredada /tienda/ hacia la ruta oficial /store */
export async function onRequestGet(context) {
  const target = new URL('/store', context.request.url);
  return Response.redirect(target.toString(), 301);
}
