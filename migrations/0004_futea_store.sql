-- ==========================================================================
-- MIGRACIÓN 0004 — FÚTEA STORE (HYBRID SPORTSWEAR · MODELO PREORDER)
-- Migración aditiva 100% segura: no elimina ni altera tablas existentes
-- ==========================================================================

-- 1. Catálogo Oficial de Productos FÚTEA Store
CREATE TABLE IF NOT EXISTS store_products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    sku_base TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    collection TEXT NOT NULL,           -- 'performance' | 'football' | 'lifestyle' | 'accessories'
    short_description TEXT,
    description TEXT,
    price REAL,                         -- NULL cuando aún no se define precio oficial
    currency TEXT DEFAULT 'COP',
    commercial_status TEXT NOT NULL DEFAULT 'COMING_SOON',
    -- Estados oficiales: DRAFT | COMING_SOON | PREORDER_OPEN | PREORDER_CLOSED |
    -- IN_PRODUCTION | QUALITY_CONTROL | READY_TO_SHIP | SHIPPED | CANCELLED
    badge_label TEXT,                   -- 'NEW' | 'PREORDER' | 'AVAILABLE' | NULL
    preorder_open_at TEXT,              -- ISO o texto confirmado (nunca inventado)
    preorder_close_at TEXT,
    estimated_delivery TEXT,
    min_order_qty INTEGER DEFAULT 1,
    payment_terms TEXT,
    purchase_terms TEXT,
    materials TEXT,
    care_instructions TEXT,
    size_guide_json TEXT,               -- JSON tabla de tallas (si aplica)
    media_slots_json TEXT,              -- JSON { frontal, posterior, detalles, en_uso, editorial }
    is_featured INTEGER DEFAULT 0,
    is_new_collection INTEGER DEFAULT 1,
    sort_order INTEGER DEFAULT 0,
    seo_title TEXT,
    seo_description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Variantes por Producto (Color, Talla, SKU y Disponibilidad)
CREATE TABLE IF NOT EXISTS store_variants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    sku TEXT UNIQUE NOT NULL,
    color_name TEXT NOT NULL,
    color_hex TEXT NOT NULL,
    size TEXT NOT NULL,                 -- 'S','M','L','XL' o 'Única'
    price_override REAL,
    stock_qty INTEGER,                  -- NULL en preventa abierta sin límite rígido
    is_available INTEGER DEFAULT 1,
    sort_order INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES store_products(id) ON DELETE CASCADE
);

-- 3. Pedidos y Reservas de Preventa (Checkout Invitado Seguro)
CREATE TABLE IF NOT EXISTS store_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_code TEXT UNIQUE NOT NULL,    -- Ej. FT-2026-8492
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_city TEXT NOT NULL,
    customer_address TEXT,
    customer_notes TEXT,
    status TEXT NOT NULL DEFAULT 'PREORDER_OPEN',
    -- Estados oficiales: PREORDER_OPEN | PREORDER_CLOSED | IN_PRODUCTION |
    -- QUALITY_CONTROL | READY_TO_SHIP | SHIPPED | CANCELLED
    payment_status TEXT NOT NULL DEFAULT 'PENDING_CONFIRMATION',
    -- Nunca marcar PAID sin confirmación real (PENDING_CONFIRMATION | CONFIRMED | REFUNDED)
    payment_provider TEXT,              -- NULL hasta configurar pasarela real
    subtotal REAL NOT NULL DEFAULT 0,
    shipping_cost REAL,                 -- NULL cuando se coordina según destino
    total REAL NOT NULL DEFAULT 0,
    currency TEXT DEFAULT 'COP',
    items_json TEXT NOT NULL,           -- Snapshot inmutable de ítems/variantes/SKUs
    admin_notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_store_products_collection ON store_products(collection);
CREATE INDEX IF NOT EXISTS idx_store_products_status ON store_products(commercial_status);
CREATE INDEX IF NOT EXISTS idx_store_products_featured ON store_products(is_featured);
CREATE INDEX IF NOT EXISTS idx_store_variants_product ON store_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_store_orders_code ON store_orders(order_code);
CREATE INDEX IF NOT EXISTS idx_store_orders_status ON store_orders(status);

-- ==========================================================================
-- SEMILLA OFICIAL: 4 COLECCIONES · 10 PRODUCTOS INDEPENDIENTES
-- Precios y fechas de preventa quedan en NULL (sin inventar datos) hasta
-- confirmación oficial desde el panel /admin/
-- ==========================================================================

INSERT OR IGNORE INTO store_products (
    slug, sku_base, name, collection, short_description, description,
    price, commercial_status, badge_label, payment_terms, purchase_terms,
    materials, care_instructions, size_guide_json, media_slots_json,
    is_featured, is_new_collection, sort_order, seo_title, seo_description
) VALUES
-- 1. PERFORMANCE (4 productos)
(
    'futea-compression', 'FT-PRF-CMP', 'FÚTEA Compression', 'performance',
    'Primera capa de compresión atlética diseñada para entrenamiento de alta intensidad.',
    'Prenda base de ajuste ceñido orientada a acompañar sesiones de entrenamiento y competencia dentro de la colección FÚTEA Performance. Ficha técnica detallada y fotografía oficial en fase de aprobación.',
    NULL, 'COMING_SOON', 'NEW',
    'Confirmación directa de preventa sin cobro automático en línea hasta habilitar pasarela.',
    'Reserva sujeta a apertura y cierre de lote de preventa oficial FÚTEA Store.',
    'Composición textil definitiva por confirmar previo a apertura de preventa.',
    'Lavar con agua fría al revés. No usar blanqueador. Secar a la sombra.',
    '[{"size":"S","chest":"88–94 cm","length":"64 cm"},{"size":"M","chest":"95–101 cm","length":"66 cm"},{"size":"L","chest":"102–108 cm","length":"68 cm"},{"size":"XL","chest":"109–116 cm","length":"70 cm"}]',
    '{"frontal":"/assets/store/placeholders/futea-compression-01.svg","posterior":"/assets/store/placeholders/futea-compression-02.svg","detalles":"/assets/store/placeholders/futea-compression-03.svg","en_uso":"/assets/store/placeholders/futea-compression-04.svg","editorial":"/assets/store/placeholders/futea-compression-05.svg","is_placeholder":true}',
    1, 1, 1,
    'FÚTEA Compression — Colección Performance | FÚTEA Store',
    'Descubre FÚTEA Compression dentro de la colección Performance de FÚTEA Store. Diseño deportivo híbrido bajo modelo de preventa oficial.'
),
(
    'futea-performance-tee', 'FT-PRF-TEE', 'FÚTEA Performance Tee', 'performance',
    'Camiseta técnica ligera pensada para rendimiento en cancha y uso diario.',
    'Camiseta atlética de corte limpio dentro de la línea SPORT × EVERYDAY. Desarrollada para ofrecer comodidad en entrenamiento y presencia sobria fuera del campo.',
    NULL, 'COMING_SOON', 'NEW',
    'Confirmación directa de preventa sin cobro automático en línea hasta habilitar pasarela.',
    'Reserva sujeta a apertura y cierre de lote de preventa oficial FÚTEA Store.',
    'Composición textil definitiva por confirmar previo a apertura de preventa.',
    'Lavar a máquina en ciclo suave con agua fría. No planchar sobre aplicaciones.',
    '[{"size":"S","chest":"92–97 cm","length":"68 cm"},{"size":"M","chest":"98–103 cm","length":"70 cm"},{"size":"L","chest":"104–110 cm","length":"72 cm"},{"size":"XL","chest":"111–118 cm","length":"74 cm"}]',
    '{"frontal":"/assets/store/placeholders/futea-performance-tee-01.svg","posterior":"/assets/store/placeholders/futea-performance-tee-02.svg","detalles":"/assets/store/placeholders/futea-performance-tee-03.svg","en_uso":"/assets/store/placeholders/futea-performance-tee-04.svg","editorial":"/assets/store/placeholders/futea-performance-tee-05.svg","is_placeholder":true}',
    1, 1, 2,
    'FÚTEA Performance Tee — Colección Performance | FÚTEA Store',
    'Camiseta deportiva FÚTEA Performance Tee de la colección oficial Performance. Consulta variantes, tallas y estado de preventa en FÚTEA Store.'
),
(
    'futea-training-short', 'FT-PRF-SHT', 'FÚTEA Training Short', 'performance',
    'Pantaloneta de entrenamiento con caída atlética y libertad de movimiento.',
    'Short deportivo versátil diseñado para sesiones de campo, gimnasio y uso cotidiano. Silueta sobria alineada con la identidad oficial FÚTEA.',
    NULL, 'COMING_SOON', 'NEW',
    'Confirmación directa de preventa sin cobro automático en línea hasta habilitar pasarela.',
    'Reserva sujeta a apertura y cierre de lote de preventa oficial FÚTEA Store.',
    'Composición textil definitiva por confirmar previo a apertura de preventa.',
    'Lavar con colores similares en agua fría. Secado natural.',
    '[{"size":"S","waist":"74–80 cm","length":"43 cm"},{"size":"M","waist":"81–87 cm","length":"45 cm"},{"size":"L","waist":"88–94 cm","length":"47 cm"},{"size":"XL","waist":"95–102 cm","length":"49 cm"}]',
    '{"frontal":"/assets/store/placeholders/futea-training-short-01.svg","posterior":"/assets/store/placeholders/futea-training-short-02.svg","detalles":"/assets/store/placeholders/futea-training-short-03.svg","en_uso":"/assets/store/placeholders/futea-training-short-04.svg","editorial":"/assets/store/placeholders/futea-training-short-05.svg","is_placeholder":true}',
    0, 1, 3,
    'FÚTEA Training Short — Colección Performance | FÚTEA Store',
    'Pantaloneta deportiva FÚTEA Training Short. Consulta tallas, variantes y disponibilidad de preventa oficial en FÚTEA Store.'
),
(
    'futea-grip-socks', 'FT-PRF-SCK', 'FÚTEA Grip Socks', 'performance',
    'Medias deportivas con sujeción orientada a estabilidad en cancha.',
    'Medias técnicas de la línea Performance pensadas para complementar tu equipamiento en fútbol y futsal con diseño limpio en tonos oficiales FÚTEA.',
    NULL, 'COMING_SOON', 'NEW',
    'Confirmación directa de preventa sin cobro automático en línea hasta habilitar pasarela.',
    'Reserva sujeta a apertura y cierre de lote de preventa oficial FÚTEA Store.',
    'Composición textil definitiva por confirmar previo a apertura de preventa.',
    'Lavar con agua fría. No usar secadora a alta temperatura.',
    '[{"size":"S/M","shoe":"36–40 EU"},{"size":"L/XL","shoe":"41–45 EU"}]',
    '{"frontal":"/assets/store/placeholders/futea-grip-socks-01.svg","posterior":"/assets/store/placeholders/futea-grip-socks-02.svg","detalles":"/assets/store/placeholders/futea-grip-socks-03.svg","en_uso":"/assets/store/placeholders/futea-grip-socks-04.svg","editorial":"/assets/store/placeholders/futea-grip-socks-05.svg","is_placeholder":true}',
    0, 1, 4,
    'FÚTEA Grip Socks — Colección Performance | FÚTEA Store',
    'Medias técnicas deportivas FÚTEA Grip Socks. Revisa tallas, variantes y disponibilidad en la tienda oficial de FÚTEA.'
),

-- 2. FOOTBALL (1 producto)
(
    'futea-football-jersey', 'FT-FTB-JRS', 'FÚTEA Football Jersey', 'football',
    'Camiseta oficial de juego FÚTEA con estética sobria, deportiva y editorial.',
    'Pieza insignia de la colección Football. Diseñada bajo el lenguaje visual oficial de FÚTEA: contraste arquitectónico en negro, blanco y acento minimalista champagne gold.',
    NULL, 'COMING_SOON', 'NEW',
    'Confirmación directa de preventa sin cobro automático en línea hasta habilitar pasarela.',
    'Reserva sujeta a apertura y cierre de lote de preventa oficial FÚTEA Store.',
    'Composición textil definitiva por confirmar previo a apertura de preventa.',
    'Lavar a mano o ciclo delicado con agua fría. No retorcer ni planchar escudos.',
    '[{"size":"S","chest":"92–97 cm","length":"69 cm"},{"size":"M","chest":"98–103 cm","length":"71 cm"},{"size":"L","chest":"104–110 cm","length":"73 cm"},{"size":"XL","chest":"111–118 cm","length":"75 cm"}]',
    '{"frontal":"/assets/store/placeholders/futea-football-jersey-01.svg","posterior":"/assets/store/placeholders/futea-football-jersey-02.svg","detalles":"/assets/store/placeholders/futea-football-jersey-03.svg","en_uso":"/assets/store/placeholders/futea-football-jersey-04.svg","editorial":"/assets/store/placeholders/futea-football-jersey-05.svg","is_placeholder":true}',
    1, 1, 5,
    'FÚTEA Football Jersey — Colección Football | FÚTEA Store',
    'Camiseta oficial FÚTEA Football Jersey. Consulta diseño, tallas, variantes y estado de preventa en FÚTEA Store.'
),

-- 3. LIFESTYLE (2 productos)
(
    'futea-tracksuit', 'FT-LFS-TRK', 'FÚTEA Tracksuit', 'lifestyle',
    'Conjunto deportivo urbano de silueta contemporánea para el día a día.',
    'Conjunto híbrido diseñado para transitar entre la previa del partido, viajes deportivos y uso cotidiano, con acabados sobrios de la colección FÚTEA Lifestyle.',
    NULL, 'COMING_SOON', 'NEW',
    'Confirmación directa de preventa sin cobro automático en línea hasta habilitar pasarela.',
    'Reserva sujeta a apertura y cierre de lote de preventa oficial FÚTEA Store.',
    'Composición textil definitiva por confirmar previo a apertura de preventa.',
    'Lavar en ciclo delicado con cierres cerrados. Secar a la sombra.',
    '[{"size":"S","chest":"94–99 cm","waist":"74–80 cm"},{"size":"M","chest":"100–106 cm","waist":"81–87 cm"},{"size":"L","chest":"107–113 cm","waist":"88–94 cm"},{"size":"XL","chest":"114–120 cm","waist":"95–102 cm"}]',
    '{"frontal":"/assets/store/placeholders/futea-tracksuit-01.svg","posterior":"/assets/store/placeholders/futea-tracksuit-02.svg","detalles":"/assets/store/placeholders/futea-tracksuit-03.svg","en_uso":"/assets/store/placeholders/futea-tracksuit-04.svg","editorial":"/assets/store/placeholders/futea-tracksuit-05.svg","is_placeholder":true}',
    1, 1, 6,
    'FÚTEA Tracksuit — Colección Lifestyle | FÚTEA Store',
    'Conjunto deportivo urbano FÚTEA Tracksuit. Estilo Hybrid Sportswear SPORT × EVERYDAY en FÚTEA Store.'
),
(
    'futea-cap', 'FT-LFS-CAP', 'FÚTEA Cap', 'lifestyle',
    'Gorra estructurada minimalista con identidad FÚTEA.',
    'Accesorio esencial de la línea Lifestyle con perfil limpio y estética deportiva urbana para acompañar cada jornada fuera de la cancha.',
    NULL, 'COMING_SOON', 'NEW',
    'Confirmación directa de preventa sin cobro automático en línea hasta habilitar pasarela.',
    'Reserva sujeta a apertura y cierre de lote de preventa oficial FÚTEA Store.',
    'Composición textil definitiva por confirmar previo a apertura de preventa.',
    'Limpieza puntual a mano con paño húmedo. No lavar en lavadora.',
    '[{"size":"Única","fit":"Ajustable 55–61 cm"}]',
    '{"frontal":"/assets/store/placeholders/futea-cap-01.svg","posterior":"/assets/store/placeholders/futea-cap-02.svg","detalles":"/assets/store/placeholders/futea-cap-03.svg","en_uso":"/assets/store/placeholders/futea-cap-04.svg","editorial":"/assets/store/placeholders/futea-cap-05.svg","is_placeholder":true}',
    0, 1, 7,
    'FÚTEA Cap — Colección Lifestyle | FÚTEA Store',
    'Gorra oficial FÚTEA Cap de la colección Lifestyle. Diseño minimalista deportivo disponible próximamente en preventa.'
),

-- 4. ACCESSORIES (3 productos)
(
    'futea-bottle', 'FT-ACC-BTL', 'FÚTEA Bottle', 'accessories',
    'Botella deportiva sobria diseñada para hidratación en cancha y oficina.',
    'Accesorio oficial de hidratación con acabado minimalista en la paleta corporativa FÚTEA. Práctica para entrenamientos, torneos y rutina diaria.',
    NULL, 'COMING_SOON', 'NEW',
    'Confirmación directa de preventa sin cobro automático en línea hasta habilitar pasarela.',
    'Reserva sujeta a apertura y cierre de lote de preventa oficial FÚTEA Store.',
    'Especificación final de material y capacidad por confirmar previo a apertura de preventa.',
    'Lavar a mano antes del primer uso y después de cada jornada. No apta para microondas.',
    NULL,
    '{"frontal":"/assets/store/placeholders/futea-bottle-01.svg","posterior":"/assets/store/placeholders/futea-bottle-02.svg","detalles":"/assets/store/placeholders/futea-bottle-03.svg","en_uso":"/assets/store/placeholders/futea-bottle-04.svg","editorial":"/assets/store/placeholders/futea-bottle-05.svg","is_placeholder":true}',
    0, 1, 8,
    'FÚTEA Bottle — Colección Accessories | FÚTEA Store',
    'Botella deportiva oficial FÚTEA Bottle de la colección Accessories. Consulta ficha técnica y estado de lanzamiento en FÚTEA Store.'
),
(
    'futea-sport-bag', 'FT-ACC-BAG', 'FÚTEA Sport Bag', 'accessories',
    'Maleta deportiva funcional para llevar tu indumentaria y equipamiento.',
    'Bolso deportivo diseñado para organizar indumentaria, calzado y accesorios de entrenamiento con estética sobria y resistente.',
    NULL, 'COMING_SOON', 'NEW',
    'Confirmación directa de preventa sin cobro automático en línea hasta habilitar pasarela.',
    'Reserva sujeta a apertura y cierre de lote de preventa oficial FÚTEA Store.',
    'Especificación final de tejido y dimensiones por confirmar previo a apertura de preventa.',
    'Limpiar con paño húmedo y jabón neutro. Secar en lugar ventilado.',
    NULL,
    '{"frontal":"/assets/store/placeholders/futea-sport-bag-01.svg","posterior":"/assets/store/placeholders/futea-sport-bag-02.svg","detalles":"/assets/store/placeholders/futea-sport-bag-03.svg","en_uso":"/assets/store/placeholders/futea-sport-bag-04.svg","editorial":"/assets/store/placeholders/futea-sport-bag-05.svg","is_placeholder":true}',
    1, 1, 9,
    'FÚTEA Sport Bag — Colección Accessories | FÚTEA Store',
    'Maleta deportiva FÚTEA Sport Bag dentro de la colección Accessories. Conoce detalles y fecha de preventa en FÚTEA Store.'
),
(
    'futea-sport-towel', 'FT-ACC-TWL', 'FÚTEA Sport Towel', 'accessories',
    'Toalla deportiva de formato práctico para cancha y entrenamiento.',
    'Toalla oficial de la colección Accessories con diseño sobrio en la identidad FÚTEA, pensada para acompañarte en partidos y sesiones de gimnasio.',
    NULL, 'COMING_SOON', 'NEW',
    'Confirmación directa de preventa sin cobro automático en línea hasta habilitar pasarela.',
    'Reserva sujeta a apertura y cierre de lote de preventa oficial FÚTEA Store.',
    'Composición textil definitiva por confirmar previo a apertura de preventa.',
    'Lavar antes del primer uso con colores similares. No usar suavizantes en exceso.',
    NULL,
    '{"frontal":"/assets/store/placeholders/futea-sport-towel-01.svg","posterior":"/assets/store/placeholders/futea-sport-towel-02.svg","detalles":"/assets/store/placeholders/futea-sport-towel-03.svg","en_uso":"/assets/store/placeholders/futea-sport-towel-04.svg","editorial":"/assets/store/placeholders/futea-sport-towel-05.svg","is_placeholder":true}',
    0, 1, 10,
    'FÚTEA Sport Towel — Colección Accessories | FÚTEA Store',
    'Toalla deportiva FÚTEA Sport Towel. Parte de la colección oficial Accessories en FÚTEA Store.'
);

-- ==========================================================================
-- SEMILLA DE VARIANTES INICIALES (COLORES OFICIALES + TALLAS POR PRODUCTO)
-- ==========================================================================

-- FÚTEA Compression (Black & White · S/M/L/XL)
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-CMP-BLK-S', 'FÚTEA Black', '#050505', 'S', 1 FROM store_products WHERE slug = 'futea-compression';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-CMP-BLK-M', 'FÚTEA Black', '#050505', 'M', 2 FROM store_products WHERE slug = 'futea-compression';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-CMP-BLK-L', 'FÚTEA Black', '#050505', 'L', 3 FROM store_products WHERE slug = 'futea-compression';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-CMP-BLK-XL', 'FÚTEA Black', '#050505', 'XL', 4 FROM store_products WHERE slug = 'futea-compression';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-CMP-WHT-M', 'Pure White', '#FFFFFF', 'M', 5 FROM store_products WHERE slug = 'futea-compression';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-CMP-WHT-L', 'Pure White', '#FFFFFF', 'L', 6 FROM store_products WHERE slug = 'futea-compression';

-- FÚTEA Performance Tee (Black & Off White · S/M/L/XL)
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-TEE-BLK-S', 'FÚTEA Black', '#050505', 'S', 1 FROM store_products WHERE slug = 'futea-performance-tee';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-TEE-BLK-M', 'FÚTEA Black', '#050505', 'M', 2 FROM store_products WHERE slug = 'futea-performance-tee';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-TEE-BLK-L', 'FÚTEA Black', '#050505', 'L', 3 FROM store_products WHERE slug = 'futea-performance-tee';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-TEE-BLK-XL', 'FÚTEA Black', '#050505', 'XL', 4 FROM store_products WHERE slug = 'futea-performance-tee';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-TEE-WHT-M', 'Off White', '#F5F5F5', 'M', 5 FROM store_products WHERE slug = 'futea-performance-tee';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-TEE-WHT-L', 'Off White', '#F5F5F5', 'L', 6 FROM store_products WHERE slug = 'futea-performance-tee';

-- FÚTEA Training Short (Black & Graphite · S/M/L/XL)
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-SHT-BLK-S', 'FÚTEA Black', '#050505', 'S', 1 FROM store_products WHERE slug = 'futea-training-short';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-SHT-BLK-M', 'FÚTEA Black', '#050505', 'M', 2 FROM store_products WHERE slug = 'futea-training-short';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-SHT-BLK-L', 'FÚTEA Black', '#050505', 'L', 3 FROM store_products WHERE slug = 'futea-training-short';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-SHT-BLK-XL', 'FÚTEA Black', '#050505', 'XL', 4 FROM store_products WHERE slug = 'futea-training-short';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-SHT-GRP-M', 'Graphite', '#1C1C1C', 'M', 5 FROM store_products WHERE slug = 'futea-training-short';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-SHT-GRP-L', 'Graphite', '#1C1C1C', 'L', 6 FROM store_products WHERE slug = 'futea-training-short';

-- FÚTEA Grip Socks (Black & White · S/M, L/XL)
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-SCK-BLK-SM', 'FÚTEA Black', '#050505', 'S/M', 1 FROM store_products WHERE slug = 'futea-grip-socks';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-SCK-BLK-LXL', 'FÚTEA Black', '#050505', 'L/XL', 2 FROM store_products WHERE slug = 'futea-grip-socks';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-SCK-WHT-SM', 'Pure White', '#FFFFFF', 'S/M', 3 FROM store_products WHERE slug = 'futea-grip-socks';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-PRF-SCK-WHT-LXL', 'Pure White', '#FFFFFF', 'L/XL', 4 FROM store_products WHERE slug = 'futea-grip-socks';

-- FÚTEA Football Jersey (Black/Gold & White/Black · S/M/L/XL)
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-FTB-JRS-BLK-S', 'FÚTEA Black', '#050505', 'S', 1 FROM store_products WHERE slug = 'futea-football-jersey';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-FTB-JRS-BLK-M', 'FÚTEA Black', '#050505', 'M', 2 FROM store_products WHERE slug = 'futea-football-jersey';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-FTB-JRS-BLK-L', 'FÚTEA Black', '#050505', 'L', 3 FROM store_products WHERE slug = 'futea-football-jersey';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-FTB-JRS-BLK-XL', 'FÚTEA Black', '#050505', 'XL', 4 FROM store_products WHERE slug = 'futea-football-jersey';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-FTB-JRS-WHT-M', 'Pure White', '#FFFFFF', 'M', 5 FROM store_products WHERE slug = 'futea-football-jersey';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-FTB-JRS-WHT-L', 'Pure White', '#FFFFFF', 'L', 6 FROM store_products WHERE slug = 'futea-football-jersey';

-- FÚTEA Tracksuit (Carbon Black · S/M/L/XL)
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-LFS-TRK-BLK-S', 'Carbon Black', '#111111', 'S', 1 FROM store_products WHERE slug = 'futea-tracksuit';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-LFS-TRK-BLK-M', 'Carbon Black', '#111111', 'M', 2 FROM store_products WHERE slug = 'futea-tracksuit';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-LFS-TRK-BLK-L', 'Carbon Black', '#111111', 'L', 3 FROM store_products WHERE slug = 'futea-tracksuit';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-LFS-TRK-BLK-XL', 'Carbon Black', '#111111', 'XL', 4 FROM store_products WHERE slug = 'futea-tracksuit';

-- FÚTEA Cap (Black & Off White · Única)
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-LFS-CAP-BLK-OS', 'FÚTEA Black', '#050505', 'Única', 1 FROM store_products WHERE slug = 'futea-cap';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-LFS-CAP-WHT-OS', 'Off White', '#F5F5F5', 'Única', 2 FROM store_products WHERE slug = 'futea-cap';

-- FÚTEA Bottle (Matte Black · Única)
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-ACC-BTL-BLK-OS', 'Matte Black', '#050505', 'Única', 1 FROM store_products WHERE slug = 'futea-bottle';

-- FÚTEA Sport Bag (Carbon Black · Única)
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-ACC-BAG-BLK-OS', 'Carbon Black', '#111111', 'Única', 1 FROM store_products WHERE slug = 'futea-sport-bag';

-- FÚTEA Sport Towel (Black & Graphite · Única)
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-ACC-TWL-BLK-OS', 'FÚTEA Black', '#050505', 'Única', 1 FROM store_products WHERE slug = 'futea-sport-towel';
INSERT OR IGNORE INTO store_variants (product_id, sku, color_name, color_hex, size, sort_order)
SELECT id, 'FT-ACC-TWL-GRP-OS', 'Graphite', '#1C1C1C', 'Única', 2 FROM store_products WHERE slug = 'futea-sport-towel';
