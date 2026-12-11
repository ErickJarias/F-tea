export async function onRequestPost(context) {
  try {
    const { request, env } = context;
    const contentType = request.headers.get('content-type') || '';

    let name = '', email = '', phone = '', area = '', message = '', portfolio_url = '', cv_r2_key = null;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      name = (formData.get('name') || '').toString().trim().slice(0, 100);
      email = (formData.get('email') || '').toString().trim().slice(0, 120);
      phone = (formData.get('phone') || '').toString().trim().slice(0, 30);
      area = (formData.get('area') || 'otra').toString().trim().slice(0, 50);
      portfolio_url = (formData.get('portfolio_url') || '').toString().trim().slice(0, 255);
      message = (formData.get('message') || '').toString().trim().slice(0, 1500);

      const cvFile = formData.get('cv');
      if (cvFile && cvFile instanceof File && cvFile.size > 0) {
        // Validar tamaño máx 5MB
        if (cvFile.size > 5 * 1024 * 1024) {
          return new Response(JSON.stringify({
            success: false,
            error: 'El archivo de currículum no debe exceder los 5 MB.'
          }), { status: 400, headers: { 'Content-Type': 'application/json' } });
        }

        if (env.BUCKET) {
          const timestamp = Date.now();
          const cleanName = cvFile.name.replace(/[^a-zA-Z0-9.-]/g, '_');
          cv_r2_key = `cvs/${timestamp}_${cleanName}`;
          await env.BUCKET.put(cv_r2_key, await cvFile.arrayBuffer(), {
            httpMetadata: { contentType: cvFile.type || 'application/pdf' }
          });
        }
      }
    } else {
      const body = await request.json();
      name = (body.name || '').trim().slice(0, 100);
      email = (body.email || '').trim().slice(0, 120);
      phone = (body.phone || '').trim().slice(0, 30);
      area = (body.area || 'otra').trim().slice(0, 50);
      portfolio_url = (body.portfolio_url || '').trim().slice(0, 255);
      message = (body.message || '').trim().slice(0, 1500);
    }

    if (!name || !email || !phone) {
      return new Response(JSON.stringify({
        success: false,
        error: 'Por favor ingresa nombre, email y teléfono de contacto.'
      }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    if (env.DB) {
      await env.DB.prepare(`
        INSERT INTO job_applications (name, email, phone, area, cv_r2_key, portfolio_url, message, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'nuevo')
      `).bind(name, email, phone, area, cv_r2_key, portfolio_url, message).run();
    }

    return new Response(JSON.stringify({
      success: true,
      message: '¡Postulación recibida con éxito! Gracias por tu interés en sumarte a la visión de FÚTEA.'
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(JSON.stringify({
      success: false,
      error: 'Error al procesar la postulación. Intenta nuevamente.'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
