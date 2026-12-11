export async function onRequestPost(context) {
  try {
    const { request, env } = context;
    const body = await request.json();

    const type = (body.type || 'general').trim().slice(0, 50);
    const name = (body.name || '').trim().slice(0, 100);
    const email = (body.email || '').trim().slice(0, 120);
    const phone = (body.phone || '').trim().slice(0, 30);
    const company = (body.company || '').trim().slice(0, 100);
    const message = (body.message || '').trim().slice(0, 2000);

    // Validaciones básicas
    if (!name || !email || !message) {
      return new Response(JSON.stringify({ 
        success: false, 
        error: 'Por favor completa todos los campos requeridos (nombre, email y mensaje).' 
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return new Response(JSON.stringify({ 
        success: false, 
        error: 'El formato del correo electrónico no es válido.' 
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Inserción en D1 si el binding está presente
    if (env.DB) {
      await env.DB.prepare(`
        INSERT INTO contact_messages (type, name, email, phone, company, message, status)
        VALUES (?, ?, ?, ?, ?, ?, 'nuevo')
      `).bind(type, name, email, phone, company, message).run();
    }

    return new Response(JSON.stringify({
      success: true,
      message: '¡Gracias por comunicarte con FÚTEA! Tu mensaje ha sido recibido y nuestro equipo se contactará pronto.'
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(JSON.stringify({
      success: false,
      error: 'Ocurrió un error al procesar tu solicitud. Intenta nuevamente.'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
