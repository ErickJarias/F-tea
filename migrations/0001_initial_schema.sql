-- Migración Inicial FÚTEA
-- Cloudflare D1 (SQLite)

-- 1. Usuarios Administradores
CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_login DATETIME
);

-- 2. Productos
CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    currency TEXT DEFAULT 'COP',
    image_url TEXT,
    gallery TEXT,
    category TEXT NOT NULL,
    is_featured INTEGER DEFAULT 0,
    is_available INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. Publicaciones / Noticias
CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    excerpt TEXT,
    content TEXT NOT NULL,
    cover_image TEXT,
    category TEXT NOT NULL,
    is_published INTEGER DEFAULT 1,
    published_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 4. Archivos Multimedia
CREATE TABLE IF NOT EXISTS media (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT NOT NULL,
    r2_key TEXT UNIQUE NOT NULL,
    public_url TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    alt_text TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 5. Mensajes de Contacto
CREATE TABLE IF NOT EXISTS contact_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL, -- 'comercial', 'patrocinio', 'general'
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    company TEXT,
    message TEXT NOT NULL,
    status TEXT DEFAULT 'nuevo',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 6. Solicitudes de Talento / Hojas de Vida
CREATE TABLE IF NOT EXISTS job_applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    area TEXT NOT NULL, -- 'deportiva', 'tecnologica', 'audiovisual', 'otra'
    cv_r2_key TEXT,
    portfolio_url TEXT,
    message TEXT,
    status TEXT DEFAULT 'nuevo',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 7. Configuración del Sitio
CREATE TABLE IF NOT EXISTS site_config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Índices para búsqueda rápida
CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_products_featured ON products(is_featured);
CREATE INDEX IF NOT EXISTS idx_posts_slug ON posts(slug);
CREATE INDEX IF NOT EXISTS idx_posts_published ON posts(is_published);
CREATE INDEX IF NOT EXISTS idx_contact_status ON contact_messages(status);
CREATE INDEX IF NOT EXISTS idx_job_status ON job_applications(status);

-- Semilla Inicial: Usuario Admin (Contraseña inicial: FuteaAdmin2024*!)
-- Hash SHA-256 de (FuteaAdmin2024*! + salt_futea_core_9921) = 2b6f125a0a3feaa3cf4d440263f90fa15fc874312674e14f09d8aa04d9c73797
INSERT OR IGNORE INTO admin_users (username, password_hash, salt) 
VALUES (
    'admin@futea.co',
    '2b6f125a0a3feaa3cf4d440263f90fa15fc874312674e14f09d8aa04d9c73797',
    'salt_futea_core_9921'
);

-- Semilla: Configuración inicial
INSERT OR IGNORE INTO site_config (key, value) VALUES
('whatsapp_number', '573100000000'),
('contact_email', 'contacto@futea.co'),
('instagram_url', 'https://instagram.com/futea'),
('youtube_url', 'https://youtube.com/@futea'),
('site_name', 'FÚTEA — Tecnología aplicada al deporte');

-- Semilla: Productos Oficiales
INSERT OR IGNORE INTO products (slug, name, description, price, category, is_featured, is_available, image_url) VALUES
('camiseta-futea-pro-black', 'Camiseta FÚTEA Pro Black Edition', 'Camiseta técnica de alto rendimiento confeccionada en tejido transpirable Dry-Tech con detalles dorados y escudo FÚTEA en termo-fijación de alta definición.', 95000, 'Indumentaria', 1, 1, '/assets/brand/product-jersey.svg'),
('hoodie-futea-tech-gold', 'Hoodie FÚTEA Tech Carbon & Gold', 'Buzo deportivo con capucha de corte moderno, forro interior térmico y acabados en dorado premium. Comodidad dentro y fuera del campo.', 145000, 'Indumentaria', 1, 1, '/assets/brand/product-hoodie.svg'),
('termo-futea-hydro-matte', 'Termo Deportivo FÚTEA Hydro Matte', 'Termo de acero inoxidable de doble capa térmica de 750ml. Mantiene bebidas frías hasta por 24 horas. Acabado negro mate y logo grabado.', 55000, 'Accesorios', 1, 1, '/assets/brand/product-bottle.svg'),
('medias-grip-pro-futea', 'Medias Técnicas de Agarre FÚTEA Grip', 'Medias de compresión con almohadillas antideslizantes hexagonales para máxima fijación en zapatillas y guayos. Mayor estabilidad en cada aceleración.', 35000, 'Accesorios', 1, 1, '/assets/brand/product-socks.svg');

-- Semilla: Publicaciones Iniciales
INSERT OR IGNORE INTO posts (slug, title, excerpt, content, category, is_published, cover_image) VALUES
('futea-tecnologia-aplicada-al-deporte', 'FÚTEA: Innovación y Tecnología Deportiva desde el Catatumbo hacia Colombia', 'Nacemos en Tibú, Norte de Santander, con la firme convicción de que el talento deportivo regional merece las mismas herramientas tecnológicas de la élite global.', '<p>En el corazón del Catatumbo nace <strong>FÚTEA</strong>, una iniciativa que une pasión deportiva, ingeniería de software, análisis de datos y producción audiovisual para transformar el ecosistema deportivo colombiano.</p><p>Nuestra visión no tiene límites geográficos: construimos plataformas escalables que conectan torneos, clubes, academias y deportistas con la visibilidad y oportunidades que merecen.</p>', 'novedad', 1, '/assets/brand/news-cover-1.svg'),
('el-ecosistema-futea-de-la-cancha-al-dato', 'El Ecosistema FÚTEA: Del Partido a la Oportunidad', 'Cómo nuestra arquitectura de datos convierte cada minuto en cancha en métricas de rendimiento y visibilidad real para deportistas y academias.', '<p>El torneo genera los datos. El contenido genera visibilidad. La tecnología organiza todo. Y el jugador se convierte en el centro del ecosistema.</p><p>Conoce los pilares que impulsan nuestras iniciativas tecnológicas Fútea Score, Fútea Scout y Fútea Play.</p>', 'articulo', 1, '/assets/brand/news-cover-2.svg');
