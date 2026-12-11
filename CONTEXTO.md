# FÚTEA — BITÁCORA Y CONTEXTO DEL PROYECTO

> **Concepto Central:** Tecnología aplicada al deporte.  
> **Origen:** Tibú, Norte de Santander (Catatumbo), Colombia — con visión de escalabilidad nacional e internacional.  
> **Paleta Oficial:** Negro grafito (`#080808` / `#111111`), Blanco suave (`#F5F5F2`) y **Dúo Tecnológico: Cyan Tech (`#00F0FF`) × Verde Neón Sport (`#00FF87`)**.  
> **Tipografía Oficial:** Orbitron (Títulos, Cifras y Telemetría) + Inter (Cuerpo de Lectura y Formularios).  
> **Estado Actual:** Publicado y operativo en producción sobre **Cloudflare Pages** y **Cloudflare D1**.

---

## 1. CREDENCIALES DE ACCESO ADMINISTRATIVO

El panel de administración se encuentra protegido y operativo en la ruta `/admin`:

* **URL de Acceso:** [https://futea.pages.dev/admin/](https://futea.pages.dev/admin/)
* **Usuario:** `admin@futea.co` (o alternativamente `admin`)
* **Contraseña Inicial:** `FuteaAdmin2024*!`
* **Mecanismo de Seguridad:** Autenticación server-side mediante la **Web Crypto API** en Cloudflare Pages Functions. Las sesiones se validan con tokens firmados con HMAC-SHA256 emitidos en cookies seguras con flags `HttpOnly`, `Secure` y `SameSite=Strict`. **No se utiliza localStorage para credenciales o tokens de sesión**.

---

## 2. INFRAESTRUCTURA Y SERVICIOS CLOUDFLARE

| Servicio | Nombre / ID | Función en el Proyecto |
| :--- | :--- | :--- |
| **Cloudflare Pages** | Proyecto: `futea` | Alojamiento y distribución en el Edge de la aplicación frontend (< 8 KB comprimidos por página). |
| **Cloudflare Pages Functions** | Directorio `/functions/` | Lógica serverless en el Edge (autenticación, middlewares de seguridad, APIs y procesamiento de formularios). |
| **Cloudflare D1** | `futea-db`<br>`b46bb003-2f4c-4633-b039-00edc560157d` | Base de datos relacional serverless basada en SQLite en la región `ENAM`. |
| **Cloudflare R2** | Bucket: `futea-media` *(opcional)* | Almacenamiento de objetos para PDFs de hojas de vida y archivos multimedia. |
| **Cloudflare Images** | Optimización CDN | Entrega y compresión automática de fotografías e imágenes en formatos modernos (AVIF / WebP). |

### Enlaces en Producción
* **Producción:** [https://futea.pages.dev/](https://futea.pages.dev/)
* **Último Despliegue Directo:** [https://50e0476a.futea.pages.dev/](https://50e0476a.futea.pages.dev/)

---

## 3. ESQUEMA DE BASE DE DATOS D1

Las 7 tablas activas y sus índices correspondientes:

1. **`admin_users`**: Almacena credenciales de administradores con contraseñas hasheadas en SHA-256 + salt único.
2. **`products`**: Catálogo de indumentaria y artículos deportivos (`id`, `slug`, `name`, `description`, `price`, `currency`, `image_url`, `category`, `is_featured`, `is_available`).
3. **`posts`**: Contenido editorial, novedades y notas de prensa (`id`, `slug`, `title`, `excerpt`, `content`, `category`, `cover_image`, `is_published`).
4. **`media`**: Registro de metadatos de archivos multimedia subidos a la plataforma.
5. **`contact_messages`**: Mensajes de contacto comercial y propuestas de patrocinio (`type`, `name`, `email`, `phone`, `company`, `message`, `status`).
6. **`job_applications`**: Solicitudes de talento deportivo, tecnológico o audiovisual (`name`, `email`, `phone`, `area`, `cv_r2_key`, `portfolio_url`, `message`, `status`).
7. **`site_config`**: Pares clave-valor dinámicos para configuración del sitio (WhatsApp de pedidos, correos de contacto, redes sociales).

---

## 4. ESTRUCTURA DEL PROYECTO (ÁRBOL DE CARPETAS)

```text
Fútea/
├── functions/                     # Lógica de Servidor en el Edge (Cloudflare Pages Functions)
│   ├── _middleware.js             # Headers globales de seguridad HTTP
│   ├── api/
│   │   ├── products.js            # GET /api/products (catálogo público)
│   │   └── posts.js               # GET /api/posts (artículos públicos)
│   ├── forms/
│   │   ├── contact.js             # POST /forms/contact (sanitización e inserción en D1)
│   │   └── apply.js               # POST /forms/apply (talento + subida de CV a R2)
│   └── admin/
│       ├── _middleware.js         # Protección criptográfica de sesión para /admin
│       ├── auth/
│       │   ├── login.js           # POST /admin/auth/login (emisión de cookie HttpOnly)
│       │   ├── logout.js          # POST /admin/auth/logout (revocación de cookie)
│       │   └── status.js          # GET /admin/auth/status (comprobación de sesión)
│       ├── products/index.js      # CRUD de productos en D1
│       ├── posts/index.js         # CRUD de publicaciones en D1
│       ├── messages/index.js      # Lectura y cambio de estado de mensajes
│       ├── applications/index.js  # Lectura y gestión de postulaciones
│       └── config/index.js        # Lectura y guardado de site_config
│
├── public/                        # Activos Estáticos Directos
│   ├── favicon.svg                # Favicon vectorizado
│   ├── robots.txt                 # Configuración de rastreo y protección de /admin
│   ├── sitemap.xml                # Mapa de sitio para indexación SEO
│   └── assets/brand/              # Identidad gráfica sin placeholders
│       ├── logo.svg               # Logo FÚTEA con énfasis en la Ú
│       ├── product-jersey.svg     # Camiseta Pro Black Edition
│       ├── product-hoodie.svg     # Buzo Carbon & Gold
│       ├── product-bottle.svg     # Termo Hydro Matte
│       ├── product-socks.svg      # Medias Grip Pro
│       ├── news-cover-1.svg       # Portada Catatumbo e Innovación
│       └── news-cover-2.svg       # Portada Ecosistema de Datos
│
├── src/                           # Código Fuente del Frontend
│   ├── index.html                 # Página Principal (/)
│   ├── contenido/index.html       # Medios y Noticias (/contenido/)
│   ├── tienda/index.html          # Tienda Oficial (/tienda/)
│   ├── contacto/index.html        # Formulario Unificado (/contacto/)
│   ├── admin/index.html           # Panel de Administración (/admin/)
│   ├── css/
│   │   ├── variables.css          # Design Tokens (Negro, Blanco, Dorado)
│   │   ├── base.css               # Reset y tipografía global
│   │   ├── components.css         # Tarjetas, botones y badges
│   │   ├── header-footer.css      # Header responsive y footer unificado
│   │   └── admin.css              # Estilos del panel de control
│   └── js/
│       ├── main.js                # Menú móvil, sticky navbar, toasts
│       ├── cart.js                # Bolsa de compras y checkout por WhatsApp
│       └── admin.js               # Lógica modular del dashboard administrativo
│
├── migrations/
│   └── 0001_initial_schema.sql    # Migración SQL de D1 con 17 instrucciones
├── dist/                          # Salida de compilación optimizada de Vite
├── package.json                   # Dependencias mínimas (Vite + Wrangler)
├── vite.config.js                 # Configuración multipágina
├── wrangler.toml                  # Configuración de Cloudflare Pages y D1
└── CONTEXTO.md                    # Este documento de bitácora
```

---

## 5. PÁGINAS Y FUNCIONALIDADES IMPLEMENTADAS

1. **`/` (Inicio)**:
   * **Hero Section:** Presentación del concepto *Tecnología aplicada al deporte* con métricas clave.
   * **Identidad:** Reseña del origen en Tibú, Norte de Santander (Catatumbo) y visión nacional/internacional.
   * **Cadena de Valor:** Jugador ➔ Partido ➔ Video ➔ Datos ➔ Perfil ➔ Scouting ➔ Oportunidad.
   * **Líneas de Negocio:** Tecnología & Software, Servicios Deportivos, FÚTEA Media.
   * **Proyectos en Desarrollo:** Presentación de *Fútea Score*, *Fútea Scout* y *Fútea Play* etiquetados como "En Desarrollo".
   * **Patrocinios:** Propuesta de valor para marcas y empresas interesadas en publicidad deportiva.
   * **Productos y Noticias Destacadas:** Integración con la tienda y el área editorial.

2. **`/contenido/`**:
   * Filtros dinámicos por tipo (Todos, Novedades, Artículos, Audiovisual).
   * Lector modal interactivo para consultar el contenido completo sin recargas.

3. **`/tienda/`**:
   * Catálogo de productos con precios en pesos colombianos (COP).
   * Carrito de conveniencia interactivo con persistencia local de comodidad.
   * Generación automática de mensaje de pedido formateado hacia **WhatsApp** (`https://wa.me/57...`).

4. **`/contacto/`**:
   * Formulario inteligente con 3 pestañas:
     * *Contacto Comercial* (para organizadores, ligas y clubes).
     * *Patrocinios* (para marcas e inversionistas).
     * *Trabaja con Nosotros* (para talento deportivo, tecnológico o audiovisual, con soporte para adjuntar CV en PDF hasta 5MB).
   * Validación en cliente y conexión server-side hacia Cloudflare D1.

5. **`/admin/`**:
   * Pantalla de Login seguro con validación criptográfica en el Edge.
   * Pestañas operativas: Resumen (métricas de actividad), Productos (inventario y disponibilidad), Contenido (publicaciones y borrador/publicado), Mensajes (bandeja de entrada con cambio de estado) y Postulaciones (descarga de CV).

---

## 6. COMANDOS ÚTILES DE GESTIÓN

* **Iniciar servidor de desarrollo local:**
  ```powershell
  npm.cmd run dev
  ```
* **Compilar para producción:**
  ```powershell
  npm.cmd run build
  ```
* **Ejecutar migraciones en base de datos D1 remota:**
  ```powershell
  npx.cmd wrangler d1 execute futea-db --remote --file=./migrations/0001_initial_schema.sql -y
  ```
* **Desplegar nueva versión a Cloudflare Pages:**
  ```powershell
  npm.cmd run build
  npx.cmd wrangler pages deploy dist --project-name=futea --branch=main
  ```

* **v1.7.0 (2026-10-07) — Modernización Visual y Estándar Web 2026 (Fases 1, 2 y 3 Completadas)**:
  * **Fase 1: Design Tokens & Identidad Visual 2026**:
    * Depuración total de residuos cromáticos dorados/marrones (`rgba(201, 162, 39, ...)`).
    * Estandarización de paleta cibernética de alto contraste: Canvas OLED (`#030508`), Glassmorphism Aeroespacial (`backdrop-filter: blur(20px) saturate(190%)`), Cyan Tech (`#00F0FF`) y Neon Volt Sport (`#00FF87`).
    * Jerarquía tipográfica de élite: adopción de `Space Grotesk` para encabezados con interletraje atlético ajustado (`-0.025em`) y `Orbitron` refinado para telemetría, display y marcadores, manteniendo `Inter` para lectura y formularios.
  * **Fase 2: Header "Dynamic Island" & Iconografía Vectorial Nativa**:
    * Rediseño de la cabecera en todas las páginas (`/`, `/tienda/`, `/contenido/`, `/contacto/`, `/admin/`) a una **Cápsula Flotante Glassmórfica (Dynamic Island)** centrada con resplandor neón sutil, indicador activo en gradiente cinético y menú hamburguesa vectorial animado.
    * Erradicación completa de emojis en elementos de navegación y HUD (`🔒`, `⚽`, `⚡`, `💬`, `🔍`, `✉️`, `📍`, etc.), sustituyéndolos por un set nativo de vectores SVG de precisión con gradientes y micro-resplandor.
    * Actualización uniforme del botón administrativo hacia una consola cibernética `ADMIN` con micro-icono de seguridad en vector.
  * **Fase 3: Asymmetrical Bento Grid System & Widgets Interactivos de Élite**:
    * **Cadena de Valor (Sección 3)**: Bento Box con córners tácticos aeroespaciales, insignias de estado y pipeline dinámico de 4 etapas (`Cancha & Atleta` ➔ `Video & Telemetría` ➔ `Pasaporte & Scouting` ➔ `Oportunidad Real`) con micro-telemetría de auditoría 100% en campo.
    * **Líneas de Negocio (Sección 4)**: Estructura Bento de 12 columnas optimizada 100% para clientes y organizadores de torneos:
      - *Servicios Deportivos & Torneos (Col 6)*: Mini pizarra táctica con nodos interactivos de jugadores (Dorsales 10, 9, 7), actas digitales y cierre en 3 minutos.
      - *FÚTEA Media & Transmisiones Pro (Col 6)*: Viewfinder HUD de grabación 4K UHD 60FPS con mástil telescópico a 8.2m y mira de telemetría.
      - *La Sinergia Total (Col 12)*: Tarjeta panorámica con 3 métricas de impacto (+40% retención de patrocinadores, <10s propagación de goles, 100% actas auditadas) y cotizador directo.
      - *Depuración*: Se eliminó la terminal de código de programador (`$ futea api ping...`) para mantener el foco en servicios deportivos reales.
    * **Iniciativas Tecnológicas FÚTEA (Sección 5)**: Estructura Bento equilibrada centrada en productos reales:
      - *FÚTEA SCORE (Col 12)*: Plataforma central operativa con simulador de partido en vivo en dos columnas, tags de torneo y acceso directo a producción (`futea-score.pages.dev`).
      - *FÚTEA SCOUT (Col 6)*: Gráfico Radar Biométrico Hexagonal SVG con 6 dimensiones de rendimiento atlético (Velocidad, Técnica, Potencia, Visión, Resistencia, Táctica) e interacción visual.
      - *FÚTEA PLAY (Col 6)*: Widget Gaming & Esports con HUD de Temporada 1, barra de progreso XP y torneos de videojuegos comunitarios.
      - *Depuración*: Se eliminó la tarjeta de infraestructura técnica / Cloudflare DevOps ("Resiliencia Extrema") por no aportar valor comercial directo al cliente.
    * **Interactividad Spotlight & 3D Tilt**: Extensión de focos de luz dinámicos por puntero y perspectiva 3D a todos los contenedores `.bento-box` en [main.js](file:///c:/Users/User/Desktop/F%C3%BAtea/src/js/main.js), y erradicación definitiva de emojis en los controles del laboratorio cinemático.
  * **Fase 4: Motor Biomecánico 3D Interactivo (Three.js, MoCap & Balística 360°)**:
    * **Esqueleto MoCap 3D en Tiempo Real**: Reemplazo total del SVG plano 2D por un motor espacial WebGL implementado en [biomech-3d.js](file:///c:/Users/User/Desktop/F%C3%BAtea/src/js/biomech-3d.js) con 17 articulaciones emisivas de luz y cilindros óseos cinéticos con materiales aerodinámicos.
    * **Entorno Deportivo Tridimensional**: Campo con líneas de área y punto de disparo en 3D, niebla OLED inmersiva y portería reglamentaria con red geométrica al fondo.
    * **Curvas Balísticas 3D**: Tubo de trayectoria continua `CatmullRomCurve3` que modela la curvatura aerodinámica Magnus en fútbol hacia el ángulo superior, y el disparo rasante láser en futsal.
* **v1.9.2 (2026-10-09) — Aislamiento del Oro Exclusivo para "Score", Restauración Sport × Tech & Video Expandible por Scroll**:
  * **Aislamiento Estricto del Color Dorado**:
    * **Diagnóstico**: Al asignar variables globales de oro, elementos de interfaz como el botón CTA "Contratar Servicios", el filtro "Todos" de la tienda, bordes del buscador y botones `.btn-gold` se habían tornado amarillos por herencia.
    * **Solución**: Se restauró la paleta global de interfaz a la temática original **Sport × Tech (Cian Neón `#00F0FF` + Verde Deportivo `#00FF87`)** en `variables.css`.
    * **Dorado Exclusivo**: El color dorado metálico oficial (`#D4AF37`) quedó estrictamente aislado e implementado **únicamente** en la palabra **Score / SCORE** a través de la clase `.score-gold-text` y estilos dedicados.
  * **Experiencia Visual Tendencia: Video Expandible por Scroll en el Home (`index.html`)**:
    * **Mecánica Sticky Pinned (Estilo Apple / Nike / Awwwards)**: Sección `#video-trend-experience` con pista de scroll de 220vh y contenedor pegajoso (`position: sticky; top: 0; height: 100vh`).
    * **Transición Progresiva e Interactiva con la Rueda del Ratón / Touch**:
      * Al entrar: Tarjeta flotante centrada de 70vw con esquinas redondeadas de 28px y halo de neón.
      * Al bajar el scroll: El video se expande fluidamente en tiempo real hasta ocupar el **98vw** de la pantalla, con esquinas que se aplanan a 6px, llenando la vista de acción deportiva inmersiva.
      * Al subir el scroll: El video se contrae suavemente de vuelta a la tarjeta original de 70vw y 28px de radio.
      * Reproduce el reel local de alta definición `/assets/video/futea-reel.mp4` a 60 FPS con aceleración por GPU y botón de control de sonido interactivo (`Audio / Sonido ON`).
      * **Cero Clutter**: Diseño puramente visual y cinemático, sin textos de relleno ni campos extras innecesarios.
  * **Refinamiento de Cabecera y Navegación**:
    * **Admin**: Únicamente el candado criptográfico SVG en botón circular limpio de 34px.
    * **Bolsa / Tienda**: Icono de bolsa deportiva con la etiqueta `Tienda` en píldora estética.
  * **Despliegue Global en Producción**:
    * Compilado con Vite y publicado activamente en Cloudflare Pages (`https://futea.pages.dev/` y `https://a90125c1.futea.pages.dev/`).

* **v1.9.1 (2026-10-08) — Sistema de Micro-Iconos SVG Vectoriales Neón (Opción 1 en Todo el Sitio)**:
  * **Erradicación Total de Emojis de Sistema Operativo**:
    * Se reemplazaron todos los emojis genéricos nativos (`⚽`, `🔊`, `🔇`, `🏆`, `🥈`, `🥉`, `🎮`, `⚡`, `🔒`, `✓`, `✕`, `🚪`, `📄`) en todas las vistas y módulos del ecosistema web por micro-iconos SVG vectoriales hipernítidos con temática Neón Sport × Tech (`--tech-cyan`, `--sport-green`, `--crimson-strike` y `--color-gold`).
    * **Cero dependencias adicionales**: Implementado con SVGs inline nativos optimizados, garantizando cero peso extra en transferencias de red y renderizado impecable a 60 FPS en displays Retina y pantallas móviles.
  * **Componentes y Módulos Actualizados**:
    * **Simulador Balístico & FÚTEA Play (`index.html` & `biomech-lab.js`)**: Botón de mute dinámico con SVG de altavoz acústico y ondas, botón de patear con balón vectorial y bandera de meta, y medallas de rango vectorial dorado/neón en el modal de fin de tanda.
    * **Bolsa de Compras & Carrito (`cart.js` & `index.html` & `tienda/index.html`)**: Icono vectorial de bolsa deportiva para estado vacío, micro-botones de eliminación con cruz vectorial neón y botón de cierre en header de drawer.
    * **Sistema Global de Notificaciones Toast (`main.js`)**: Indicadores de éxito (`✓`), error (`✕`) y alerta con vectores SVG coloreados en Verde Neón (`--sport-green`), Rojo Impacto (`--crimson-strike`) y Dorado (`--color-gold`).
    * **Módulos Multimedia & Modales (`contenido/index.html`)**: Botones de cierre de video modal, artículo dinámico y controles de navegación de la galería lightbox (`❮` y `❯`) reemplazados por chevrons vectoriales limpios.
    * **Formularios de Contacto y Talento (`contacto/index.html`)**: Alertas de confirmación de envío y error con micro-vectores SVG de validación.
    * **Panel de Administración (`admin/index.html` & `admin.js`)**: Botón de inicio de sesión con candado criptográfico SVG, botón de cierre de sesión con icono de logout vectorial, badges de estado de mensajes y enlace de visualización de CV con documento vectorial.
  * **Despliegue Global en Producción**:
    * Compilación con Vite y publicación activa en Cloudflare Pages (`https://futea.pages.dev/` y `https://80daaf1e.futea.pages.dev/`).

* **v1.9.0 (2026-10-07) — FÚTEA PLAY: Minijuego Desafío Francotirador Balístico (Tanda de 5 Tiros, Audio Web Hi-Fi, Rangos y WhatsApp)**:
  * **Modo de Juego Interactivo sobre el Simulador Balístico**:
    * Conversión del laboratorio cinemático en una experiencia lúdica gamificada: **Tanda de 5 Tiros** con acumulación de puntaje en tiempo real, calibración física y evaluación de precisión.
    * **Sistema de Puntuación Basado en Cuadrantes**:
      - Escuadras Superiores (`top-left`, `top-right`): 1.000 pts base (*Golazo imparable al ángulo*).
      - Postes Laterales Medios (`mid-left`, `mid-right`): 750 pts base.
      - Travesaño Superior (`top-center`): 600 pts base.
      - Base de los Postes (`low-left`, `low-right`): 500 pts base.
      - Centro y Piso (`mid-center`, `low-center`): 200 pts base (*Fácil bloqueo frontal*).
    * **Bonificaciones de Telemetría Real**:
      - Velocidad de Salida: +150 a +250 pts adicionales al superar los 98 y 108 km/h.
      - Efecto Magnus: +120 a +250 pts adicionales al superar los 300 y 480 RPM con comba pronunciada.
  * **Sintetizador de Audio Dinámico Hi-Fi con Web Audio API (0 Dependencias)**:
    * Generación algorítmica de audio procedural en el navegador:
      - *Golpeo del balón*: Oscilador triangular en rampa descendente (170 Hz ➔ 36 Hz) simulando el impacto del pie.
      - *Gol en red neón*: Arpegios armónicos senoidales (D5/A5 o C5/E5) con caída suave.
      - *Impacto en poste / travesaño*: Tono cuadrado metálico seco (840 Hz ➔ 420 Hz).
      - *Victoria / Tanda completada*: Fanfarria triunfal en arpegio mayor C5-E5-G5-C6.
    * Botón de activación/silenciamiento rápido (`🔊 / 🔇`) en la barra del marcador.
  * **Feedback Visual Inmersivo en Pantalla**:
    * Notificación flotante de impacto (`.floating-score-notice`) con animación `@keyframes floatScoreAnim` que muestra los puntos ganados y el sector alcanzado.
    * Marcador en vivo integrado (`#game-live-score`, `#game-sidebar-score`, `#game-hud-last-points`).
    * Barra de estado de tiros con bolitas indicadoras (`.game-shot-dot`) que marcan los tiros realizados y el turno activo.
  * **Modal de Resultados, Rangos de Rendimiento y Desafío WhatsApp**:
    * Cálculo automático de rango al finalizar los 5 disparos:
      - $\ge 3.800\text{ pts}$: 🏆 **Crack de Élite Catatumbo** (*Precisión quirúrgica legendaria*).
      - $\ge 2.400\text{ pts}$: 🥈 **Especialista de Balón Parado** (*Gran pegada y trayectoria depurada*).
      - $< 2.400\text{ pts}$: 🥉 **Semillero en Formación** (*Buen ensayo balístico*).
    * Botón de revancha instantánea (`Jugar Otra Tanda`) que reinicia el ciclo sin recargar la página.
    * Enlace directo a WhatsApp para compartir el récord con amigos y grupos de fútbol con mensaje preformateado.

* **v1.8.0 (2026-10-07) — FÚTEA Media Hub: YouTube Spotlight (Final Torneo M24), Torneos, Fotoperiodismo & Crónicas**:
  * **Spotlight de YouTube — Final Torneo M24**:
    * Implementación del reproductor estelar in-site para **"PARTIDAZO - FINAL TORNEO M24"** (`KKZSGJvQLnY`) conectado al canal oficial de YouTube (**@futealab**).
    * Fachada ultraligera (lite-embed) con miniatura oficial en HD (`maxresdefault.jpg`), botón Neón de Play y carga bajo demanda del iframe (`youtube-nocookie.com`) sin transferencias iniciales pesadas.
    * Bloque de conversión comercial para organizadores de torneos: *"¿Quieres que la final de tu torneo tenga cobertura profesional con mástil a 8.2m y datos?"* con botón directo a WhatsApp.
  * **Sistema de 4 Pestañas Multimedia en `/contenido/`**:
    * `📺 Videos & Partidos`: Spotlight de la Final M24 + Grilla de producciones y reels de coliseo (Cúcuta vs Santander) y mástil telescópico a 8.2m.
    * `🏆 Torneos Cobertura`: Fichas completas de torneos (*Torneo M24*, *Torneo Departamental de Futsal Cúcuta*, *Semilleros Catatumbo*) con estado de cobertura y accesos directos a video y Fútea Score.
    * `📸 Galería de Campo (Lightbox 2026)`: Fototeca de 9 tomas auténticas de torneos en alta resolución con visor modal a pantalla completa, navegación táctil/teclado y metadatos de cancha.
    * `📰 Noticias & Crónicas`: Publicaciones editoriales dinámicas encabezadas por la crónica completa de la Final del Torneo M24 con video de YouTube integrado y botón de compartir en WhatsApp.
  * **Búsqueda en Vivo & Filtrado Unificado**: Buscador instantáneo que filtra videos, torneos, crónicas y fotos al teclear.

* **v1.7.0 (2026-10-07) — Simulador Balístico Interactivo & Telemetría Cinemática (Visión Computacional Sport × Tech)**:
  * **Alineación Definitiva con el Negocio Real de FÚTEA**: En lugar de un render biomecánico clínico de esqueleto ortopédico (MoCap médico), se tomó la decisión estratégica de representar la verdadera esencia tecnológica de FÚTEA en Catatumbo: **telemetría óptica desde mástiles a 8.2m, tracking vectorial de balón, cinemática de remate, aerodinámica y probabilidad de gol (xG)**.
  * **Shot Tracer 3D en Perspectiva Isométrica (60 FPS)**:
    * Motor balístico de alta precisión en [biomech-lab.js](file:///c:/Users/User/Desktop/F%C3%BAtea/src/js/biomech-lab.js) con curvas Bezier cúbicas reactivas al **Efecto Magnus** ($\text{Desviación} \propto \text{RPM}$) y velocidad de salida ($\text{km/h}$).
    * Proyección isométrica de cancha reglamentaria, área grande, punto penal y portería tridimensional iluminada con red vectorial responsiva.
    * Animación de profundidad espacial: el balón reduce dinámicamente su escala óptica en un 45% a medida que viaja hacia el arco, emitiendo ondas de choque en el impacto del pie y sacudiendo la red (`net-shake`) al batir al arquero.
  * **Selector de 3 Posiciones Tácticas de Disparo**:
    * `Tiro Libre (24m)`: Remate de media distancia con pronunciada comba aérea.
    * `Borde de Área (16m)`: Golpeo frontal de colocación o potencia.
    * `Punto Penal (11m)`: Disparo de máxima tensión desde los doce pasos.
  * **Diana de Portería Interactiva (Matriz 3x3 de Gol con xG)**:
    * Matriz de 9 cuadrantes (`Escuadras`, `Postes medios`, `Base de palos` y `Centro`) con cálculo en vivo de probabilidad de gol esperada (`xG`), tiempo exacto de vuelo de balón y energía cinética en Joules ($E = \frac{1}{2} m v^2$).
    * Interacción bidireccional total: pulsar cualquier cuadrante de la diana calibra de inmediato los sliders y ejecuta el tiro; alternativamente, mover los sliders de potencia o rotación ilumina en tiempo real la zona predicha por la trayectoria balística.
  * **Diferenciación Técnica FÚTEA Campo (11 vs 11) vs Salón (Microfútbol)**:
    * *Fútbol Campo*: Empeine total, comba aerodinámica Magnus de hasta +1.8m de desvío lateral, tacos cónicos FG sobre césped natural.
    * *Fútbol de Salón*: Punterazo seco de coliseo a más de 110 km/h, casi nula rotación aérea (trayectoria láser directa), suela vulcanizada IN sobre tabloncillo con frenado instantáneo.
  * **Optimización Extrema de Rendimiento y Carga**:
    * Eliminación del peso masivo de Three.js (~567 kB de vendor): el nuevo motor balístico pesa únicamente **9.25 kB (3.03 kB gzipped)**, cargado bajo demanda solo si la sección existe.
    * Cero dependencias externas adicionales, nitidez vectorial infinita en pantallas Retina/4K y 60 FPS garantizados incluso en smartphones de gama media en zonas de baja conectividad.

* **v1.6.0 (2026-09-28) — Tienda Oficial Sport × Tech, Editor Administrativo de Productos y Nuevo WhatsApp**:
  * **Renovación Visual de la Tienda Oficial**: Actualización del catálogo con productos alineados a la estética Sport × Tech (Cian Eléctrico `#00F0FF`, Verde Neón `#00FF87` y negro grafito). Se crearon y optimizaron imágenes WebP de 800×800 px para los 4 artículos insignia:
    * `Camiseta FÚTEA Pro Sport × Tech` ($95.000 COP) — Tejido Aerodry transpirable, corte ergonómico y escudo termoformado.
    * `Hoodie FÚTEA Tech Carbon & Volt` ($145.000 COP) — Forro polar ultraligero con cremallera termosellada impermeable.
    * `Termo Deportivo FÚTEA Hydro Volt (750ml)` ($55.000 COP) — Acero 18/8 con aislamiento térmico al vacío 24h frío / 12h calor.
    * `Medias Técnicas de Agarre FÚTEA Grip Pro` ($35.000 COP) — Almohadillas hexagonales antideslizantes de grado médico.
  * **Editor de Productos Completo en `/admin`**:
    * Implementación de modal dinámico que permite tanto **Crear (`POST`)** como **Editar (`PUT`)** cualquier producto existente directamente en el panel.
    * Selector rápido con botones preajustados de imagen para seleccionar los assets oficiales con un solo clic, permitiendo además rutas personalizadas o URLs externas.
    * Integración de actualización de `image_url` en la API edge de Cloudflare Pages (`functions/admin/products/index.js`).
    * Carga automática y persistencia de configuración del sitio (`site_config`) en base de datos D1.
  * **Sincronización Dinámica Tienda ⇄ Base de Datos D1**:
    * Actualización de registros de productos remotos en la base de datos `futea-db` en Cloudflare D1.
    * Carga asíncrona en cliente tanto en `/tienda/` como en la sección destacada de `index.html` para que cualquier cambio realizado desde `/admin` se refleje de inmediato en la tienda pública sin necesidad de recompilar el sitio.
  * **Canal Oficial de Pedidos WhatsApp Actualizado**:
    * Asignación del nuevo número oficial **`3244996830`** (`+57 324 499 6830` / `573244996830`) para la finalización de compra del carrito (`checkoutViaWhatsApp`), botones directos de atención y formularios de contacto.
  * **Despliegue Global en Producción**:
    * Compilación con Vite y publicación activa en Cloudflare Pages (`https://futea.pages.dev/` y `https://4b335ab2.futea.pages.dev/`).

* **v1.5.0 (2026-09-27) — Evolución de Marca: Dúo Tecnológico (Cyan Tech × Verde Neón Sport)**:
  * **Reemplazo Estratégico del Dorado Tradicional**: Se sustituyó el color dorado por la paleta futurista de alto rendimiento **Cyan Cibernético (`#00F0FF`) y Verde Neón Volt (`#00FF87`)**, alineando la identidad visual con la realidad de **FÚTEA** (ingeniería de software, sensores en vivo, telemetría, video táctico y césped digital).
  * **Gradiente de Identidad "Sport × Tech"**: Implementación del gradiente `linear-gradient(135deg, #00F0FF 0%, #00FF87 100%)` en botones de llamado a la acción (`.btn-gold` / `.btn-accent`), titulares en gradiente (`.text-gradient-gold`), badges de telemetría y resplandores sutiles sobre el fondo negro grafito (`#080808`).
  * **Nuevo Asset de Logotipo Eléctrico**: Generación de `futea-logo-electric.png` con el flujo de gradiente Cyan ➔ Verde Neón a lo largo de la tipografía `FúTEA`, conservando la nitidez de la versión monocromática blanca para máxima versatilidad.
  * **Despliegue Global**: Compilado y publicado en producción en Cloudflare Pages (`https://futea.pages.dev/` y `https://ae4c6a76.futea.pages.dev/`).

* **v1.4.0 (2026-09-27) — Alineación Tipográfica con el Logotipo (Fórmula Orbitron + Inter)**:
  * **Integración de Orbitron en Títulos y Telemetría**: Se incorporó la familia tipográfica `Orbitron` (pesos 600, 700, 800, 900 de Google Fonts) como tipografía principal de encabezados (`--font-heading`). Esta fuente comparte exactamente las proporciones extendidas, esquinas exteriores suavizadas y cortes rectos del logotipo original **FúTEA**.
  * **Preservación de Inter para Lectura y Respetabilidad**: Se consolidó `Inter` (`--font-body`) para todos los párrafos de texto, descripciones de productos, notas editoriales y formularios, garantizando seriedad institucional, excelente legibilidad en dispositivos móviles y evitando saturación visual.
  * **Ajustes de Escala y Tracking Aerodinámico**:
    * Encabezados `h1`, `h2`, `h3`, `h4`: `letter-spacing: 0.025em` a `0.035em` con interlineado dinámico de `1.22`.
    * Botones principales (`.btn`): `letter-spacing: 0.04em; font-size: 0.86rem; font-weight: 700;`.
    * Menú de navegación (`.nav-link`): mayúsculas técnicas con `letter-spacing: 0.05em; font-size: 0.82rem;`.
    * Badges y Telemetría (`.badge`, `.section-tag`, `.carousel-telemetry`): tracking extendido de `0.06em` a `0.1em`.
  * **Despliegue Global**: Compilado y publicado en producción en Cloudflare Pages (`https://futea.pages.dev/` y `https://b29b4aeb.futea.pages.dev/`).

* **v1.3.0 (2026-09-27) — Logotipo Oficial FúTEA, Video desde Minuto 2:00 y Carrusel Ampliado Corregido**:
  * **Integración del Logotipo Oficial Original**: Se ubicó e integró el logotipo auténtico de **FÚTEA** (tipografía futurista deportiva con esfera/punto flotante de diseño sobre la `ú` extraído directamente de `images/636843256...`). Se procesó en alta definición con transparencia (`futea-logo-transparent.png`, 5 KB y WebP, 3.6 KB) y variante dorada, reemplazando el isotipo anterior en las barras de navegación principales (`header`), pie de página (`footer`) y panel administrativo (`/admin`).
  * **Video desde el Minuto 2:00 (`00:02:00`)**: Se extrajo y recodificó el metraje oficial del partido **Cúcuta Futsal vs Santander** a partir exactamente del minuto 2:00:
    * `hero-ambient.mp4`: Loop cinematográfico ambiental de 12 segundos mostrando el Coliseo de Norte de Santander, la cancha reglamentaria y la atmósfera deportiva profesional.
    * `futea-reel.mp4`: Corte extendido de 32 segundos en alta definición con audio estéreo sincronizado, capturando la preparación táctica, activación y cheering del plantel profesional para el modal interactivo.
    * `hero-poster.webp`: Fotograma de alta definición para precarga instantánea sin flash en blanco.
  * **Corrección de Orientación y Expansión a 8 Slides Reales**:
    * Se corrigió la rotación de las fotografías tomadas con cámara réflex que aparecían giradas de lado (`rotate(270)` para verticalizar las tomas de campo sin distorsión).
    * Se implementó técnica de *pillarbox con fondo difuminado ambiental* para imágenes verticales (`showcase-3.webp` y `showcase-8.webp`), preservando el encuadre completo de pies a cabeza sin cortar balones ni siluetas.
    * Se expandió el carrusel a **8 diapositivas dinámicas**:
      1. Disputa aérea frente al arco en torneo departamental (`IMG_1273`).
      2. Conducción táctica y dorsal 10 sobre césped bajo cielo abierto (`IMG_1258`).
      3. Semillero infantil y formación juvenil con uniforme oficial Villarreal CF (`IMG_3343`).
      4. Vista panorámica y transmisión oficial desde el Coliseo de Cúcuta (minuto 2:00).
      5. Alegría y talento infantil en cancha local (`IMG_3350`).
      6. Plantel profesional en sesión de calentamiento y telemetría (minuto 2:30).
      7. Dominio y técnica individual con balón (`IMG_3353`).
      8. Mástil telescópico de grabación de fútbol para análisis de rendimiento y scouting (`685716700...`).
  * **Despliegue Global**: Compilado y publicado en producción en Cloudflare Pages (`https://futea.pages.dev/` y `https://bdb3aaf5.futea.pages.dev/`).

* **v1.2.0 (2026-09-27) — Experiencia Multimedia Avanzada (Hero Video + Carrusel de Cobertura)**:
  * **Hero Cinematográfico con Video Ambient**: Fondo de video en loop continuo silencioso (`autoplay loop muted playsinline`) ultraliviano (**0.62 MB**) extraído de partidos reales, protegido con viñeta y overlay oscuro grafito (`#080808` al 75%) que preserva la legibilidad perfecta de los títulos y botones.
  * **Modal Cinematográfico de Video Reel**: Botón interactivo *"▶ Ver Reel Deportivo (HD)"* en el Hero que abre un reproductor modal optimizado (**1.54 MB**) para visualizar las jugadas y producción audiovisual con controles y sonido.
  * **Carrusel Interactivo "FÚTEA en Acción"**: Slider de alta fidelidad con 5 fotografías reales de torneos y competencias en Norte de Santander procesadas a formato WebP (< 85 KB cada una), overlays de telemetría deportiva en vivo (`Streaming 1080p`, `Analítica 99.4%`, `Scouting Ready`), rotación automática de 5 segundos con pausa en hover y soporte táctil para deslizamiento en móviles (touch swipe).
  * **Despliegue Global**: Compilado y publicado en producción en Cloudflare Pages (`https://futea.pages.dev/`).

* **v1.1.0 (2026-09-27) — Rediseño Completo de Identidad Visual**:
  * **Paleta Oficial Refinada**: Base negro grafito multicapa (`#080808`, `#111111`, `#161616`), blanco suave de alto contraste (`#F5F5F2`) y dorado metálico de precisión (`#C9A227` principal, `#E4C45A` highlight).
  * **Sistema Tipográfico Oficial**: `Space Grotesk` (600, 700) para títulos contundentes deportivos/tecnológicos; `Inter` (400, 500, 600) para lectura limpia multidispositivo.
  * **Símbolo de Marca Exclusivo**: Isotipo geométrico en vector dinámico (F atlética con 12° de inclinación, barras aerodinámicas de velocidad y nodo de datos/aceleración).
  * **Versiones del Logotipo**: Símbolo independiente (`symbol.svg`), Wordmark con acento en la Ú (`logo-wordmark.svg`), versión para fondos oscuros (`logo.svg`), fondos claros (`logo-dark.svg`) y dorada metálica (`logo-gold.svg`).
  * **Rediseño Integral de Componentes**: Botones con jerarquía deportiva (dorado metálico principal, outline grafito con hover dorado), tarjetas multicapa, badges de estado e iconografía outline moderna.
  * **Actualización Global**: Aplicado uniformemente en `/`, `/contenido/`, `/tienda/`, `/contacto/` y `/admin/`.
  * **Despliegue en Cloudflare**: Publicado exitosamente en `https://futea.pages.dev/`.

* **v1.0.0 (2026-09-25) — Despliegue Inicial Completo**:
  * Creación del proyecto desde cero sin reutilizar código obsoleto.
  * Implementación del sistema de diseño inicial y arquitectura nativa Cloudflare (Pages, Functions, D1).
  * Creación y despliegue de las 5 rutas principales y base de datos remota D1 (`futea-db`).
  * Implementación de autenticación segura en el Edge para el panel administrativo con cookies `HttpOnly`.
  * Publicación exitosa en `https://futea.pages.dev/`.
