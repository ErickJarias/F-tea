# FÚTEA — Tecnología Aplicada al Deporte

Sitio web oficial y plataforma institucional de **FÚTEA**, ecosistema de tecnología deportiva nacido en **Tibú, Norte de Santander (Catatumbo)** con proyección hacia Cúcuta, Colombia y el mercado internacional.

- **Producción:** https://futea.pages.dev
- **Plataforma de Torneos (FÚTEA Score):** https://futea-score.pages.dev

---

## Ecosistema reflejado en la plataforma

| Unidad | Descripción | Estado |
|---|---|---|
| **FÚTEA Score** | Gestión digital de torneos, actas móviles, tablas de posiciones y estadísticas en vivo (`futea-score.pages.dev`). | En producción |
| **FÚTEA Media** | Cobertura audiovisual de torneos, grabación con mástil telescópico de 8.2m, galería y **YouTube Goals Hub** sincronizado con Cloudflare D1. | En producción |
| **FÚTEA Academy** | Formación deportiva, semilleros y metodología para categorías base. | Activo |
| **FÚTEA Scout** | Pasaporte digital del jugador e integración de video-highlights por código o nombre desde `/api/youtube`. | En desarrollo |
| **FÚTEA Play** | Comunidad deportiva, retos y cultura futbolera. | Activo |

---

## Arquitectura técnica

El proyecto está construido sobre plataforma web nativa sin frameworks CSS pesados:

- **Frontend multipágina (Vite):**
  - `/` ([src/index.html](src/index.html)) — Landing institucional con **Estadio Arquitectónico 3D** interactivo (Three.js), Bento Grid del ecosistema, galería *FÚTEA en Acción*, tira en vivo de últimos goles de YouTube y muestra de tienda.
  - `/contenido/` ([src/contenido/index.html](src/contenido/index.html)) — Media Hub con goles de la última fecha, archivo filtrable por torneo/fecha, galería fotoperiodística y crónicas.
  - `/tienda/` ([src/tienda/index.html](src/tienda/index.html)) — Catálogo técnico oficial con bolsa de pedido vía WhatsApp y sincronización D1.
  - `/contacto/` ([src/contacto/index.html](src/contacto/index.html)) — Alianzas comerciales, licenciamiento de FÚTEA Score, patrocinios y postulaciones.
  - `/admin/` ([src/admin/index.html](src/admin/index.html)) — Panel operativo privado (protegido por sesión y excluido de buscadores mediante `X-Robots-Tag: noindex, nofollow, noarchive`).
  - `/404.html` ([src/404.html](src/404.html)) — Página 404 personalizada con navegación de recuperación.
- **Gráficos 3D WebGL:** [src/js/scroll-ball-3d.js](src/js/scroll-ball-3d.js) implementa la cancha reglamentaria 3D en Three.js con franjas de césped procedurales, líneas geométricas, símbolo oficial FÚTEA en el círculo central, doble arco, gradas, 4 torres de iluminación, pases animados Broadcast y HUD de 6 estaciones, cumpliendo límites de `devicePixelRatio <= 2`, pausa en segundo plano y liberación explícita de memoria (`dispose()`).
- **Backend Serverless & Base de Datos:** Cloudflare Pages Functions en `functions/` y **Cloudflare D1** (`futea-db`) con consultas preparadas (`.bind()`), paginación por cursor y sincronización automática de playlists de YouTube (`functions/_shared/youtube-sync.js`).

---

## Sistema de Identidad Visual

- **Colores oficiales:**
  - FÚTEA Black: `#050505`
  - Pure White: `#FFFFFF`
  - Champagne Gold (uso mínimo y especial): `#B99A58`
  - Escala neutral de Carbon (`#111111`) a Off White (`#F5F5F5`) con soporte completo para **Modo Oscuro y Modo Claro**.
- **Tipografía local (`public/fonts/`):**
  - **Satoshi** (`400`, `500`, `700`, `900`) para encabezados, navegación e interfaz.
  - **Oswald** (`500–700`, `tabular-nums`) para marcadores, cronómetros, dorsales, rankings y métricas deportivas.
- **Logotipos y patrones:** centralizados en `public/assets/brand/` (`logo/`, `patterns/`, `templates/`, `mockups/`).

---

## Estructura del repositorio

```text
.
├── functions/              # Cloudflare Pages Functions (API, formularios, auth y middleware)
│   ├── _middleware.js      # Cabeceras de seguridad HTTP y caché Edge diferenciada
│   ├── _shared/            # Utilidades compartidas (sincronización YouTube RSS/Atom)
│   ├── admin/              # Endpoints protegidos del panel administrativo
│   ├── api/                # Endpoints públicos (products, tienda, posts, youtube)
│   └── forms/              # Recepción de contacto y postulaciones
├── migrations/             # Esquemas SQLite para Cloudflare D1 (0001 - 0003)
├── public/                 # Recursos estáticos (brand, fonts, images, products, robots.txt, sitemap.xml)
├── scripts/                # Scripts auxiliares de optimización de medios y logotipos
├── src/                    # Código fuente frontend (HTML multipágina, CSS modular y JS ES Modules)
├── vite.config.js          # Configuración de build multipágina
└── wrangler.toml           # Configuración de Cloudflare Pages y binding D1
```

---

## Desarrollo local y despliegue

### Requisitos
- Node.js 18+
- Wrangler CLI autenticado con tu cuenta de Cloudflare (`npx wrangler login`)

### Comandos principales

```bash
# Instalar dependencias
npm install

# Servidor de desarrollo frontend (Vite)
npm run dev

# Compilar para producción (genera dist/)
npm run build

# Probar localmente con Cloudflare Pages Functions + D1 local
npm run pages:dev

# Aplicar migraciones D1 (local o remoto)
npx wrangler d1 execute futea-db --remote --file=./migrations/0001_initial_schema.sql
npx wrangler d1 execute futea-db --remote --file=./migrations/0002_youtube_goals.sql
npx wrangler d1 execute futea-db --remote --file=./migrations/0003_youtube_scout_link.sql

# Compilar y desplegar a producción en Cloudflare Pages
npm run deploy
```

---

## SEO y seguridad

- Metadatos únicos por página, `canonical`, `hreflang="es-CO"`, Open Graph, Twitter Cards y datos estructurados **JSON-LD** verificados (`Organization`, `WebSite`, `SoftwareApplication`, `CollectionPage`, `Store`, `ContactPage`, `BreadcrumbList`).
- [public/robots.txt](public/robots.txt) y [public/sitemap.xml](public/sitemap.xml) configurados para rastreo limpio.
- Cabeceras de seguridad (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) y caché Edge diferenciada (`public, max-age=60, s-maxage=300` en páginas públicas; `no-store` en `/admin/`).
