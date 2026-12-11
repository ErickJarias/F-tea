/* ==========================================================================
   FÚTEA STORE — CATÁLOGO CANÓNICO, COLECCIONES Y ESTADOS PREORDER OFICIALES
   Fuente compartida entre API pública, SSR Edge (/store/*) y panel Admin
   ========================================================================== */

export const STORE_COLLECTIONS = {
  performance: {
    key: 'performance',
    name: 'Performance',
    tagline: 'Entrenamiento de alta exigencia',
    description: 'Prendas técnicas orientadas a compresión, ligereza y control en cancha y gimnasio.',
    banner: '/assets/store/placeholders/cat-performance.svg',
    seoTitle: 'Performance — Indumentaria Técnica | FÚTEA Store',
    seoDescription: 'Explora la colección Performance de FÚTEA Store: Compression, Performance Tee, Training Short y Grip Socks bajo modelo de preventa oficial.'
  },
  football: {
    key: 'football',
    name: 'Football',
    tagline: 'Identidad oficial de juego',
    description: 'Diseño sobrio de competencia inspirado en el lenguaje visual editorial de FÚTEA.',
    banner: '/assets/store/placeholders/cat-football.svg',
    seoTitle: 'Football — Camiseta Oficial de Juego | FÚTEA Store',
    seoDescription: 'Descubre FÚTEA Football Jersey en FÚTEA Store. Estética deportiva premium y preventa oficial.'
  },
  lifestyle: {
    key: 'lifestyle',
    name: 'Lifestyle',
    tagline: 'Sport × Everyday fuera de cancha',
    description: 'Siluetas deportivas contemporáneas pensadas para acompañarte todos los días.',
    banner: '/assets/store/placeholders/cat-lifestyle.svg',
    seoTitle: 'Lifestyle — Sportswear Urbano | FÚTEA Store',
    seoDescription: 'Colección Lifestyle de FÚTEA Store: FÚTEA Tracksuit y FÚTEA Cap. Diseño híbrido deportivo para el día a día.'
  },
  accessories: {
    key: 'accessories',
    name: 'Accessories',
    tagline: 'Equipamiento esencial de jornada',
    description: 'Accesorios funcionales de entrenamiento y competencia con acabados oficiales FÚTEA.',
    banner: '/assets/store/placeholders/cat-accessories.svg',
    seoTitle: 'Accessories — Equipamiento Deportivo | FÚTEA Store',
    seoDescription: 'Accesorios deportivos oficiales FÚTEA Store: FÚTEA Bottle, Sport Bag y Sport Towel en preventa oficial.'
  }
};

export const PREORDER_STATUSES = {
  DRAFT: {
    code: 'DRAFT',
    label: 'Borrador interno',
    publicVisible: false,
    canOrder: false,
    badge: null,
    step: 0,
    description: 'Producto en preparación interna.'
  },
  COMING_SOON: {
    code: 'COMING_SOON',
    label: 'Próximo lanzamiento',
    publicVisible: true,
    canOrder: false,
    badge: 'NEW',
    step: 1,
    description: 'Diseño en validación final. Pronto se anunciará la fecha de apertura de preventa.'
  },
  PREORDER_OPEN: {
    code: 'PREORDER_OPEN',
    label: 'Preventa abierta',
    publicVisible: true,
    canOrder: true,
    badge: 'PREORDER',
    step: 2,
    description: 'Lote abierto para reserva. Tu pedido queda registrado en cola de producción oficial.'
  },
  PREORDER_CLOSED: {
    code: 'PREORDER_CLOSED',
    label: 'Preventa cerrada',
    publicVisible: true,
    canOrder: false,
    badge: null,
    step: 3,
    description: 'La ventana de reservas cerró. Los pedidos confirmados pasan a fabricación.'
  },
  IN_PRODUCTION: {
    code: 'IN_PRODUCTION',
    label: 'En producción',
    publicVisible: true,
    canOrder: false,
    badge: null,
    step: 4,
    description: 'El lote confirmado está actualmente en proceso de confección y fabricación.'
  },
  QUALITY_CONTROL: {
    code: 'QUALITY_CONTROL',
    label: 'Control de calidad',
    publicVisible: true,
    canOrder: false,
    badge: null,
    step: 5,
    description: 'Verificación unidad por unidad de acabados, tallaje y empaque oficial.'
  },
  READY_TO_SHIP: {
    code: 'READY_TO_SHIP',
    label: 'Listo para despacho',
    publicVisible: true,
    canOrder: true,
    badge: 'AVAILABLE',
    step: 6,
    description: 'Unidades listas en bodega para despacho y entrega coordinada.'
  },
  SHIPPED: {
    code: 'SHIPPED',
    label: 'Enviado',
    publicVisible: true,
    canOrder: false,
    badge: null,
    step: 7,
    description: 'Pedido despachado hacia la dirección acordada.'
  },
  CANCELLED: {
    code: 'CANCELLED',
    label: 'Cancelado',
    publicVisible: false,
    canOrder: false,
    badge: null,
    step: -1,
    description: 'Lote o pedido cancelado.'
  }
};

export const ORDER_TIMELINE = [
  'PREORDER_OPEN',
  'PREORDER_CLOSED',
  'IN_PRODUCTION',
  'QUALITY_CONTROL',
  'READY_TO_SHIP',
  'SHIPPED'
];

export function safeParseJson(str, fallback = null) {
  if (!str) return fallback;
  if (typeof str === 'object') return str;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

export function normalizeProductRow(row, variants = []) {
  const media = safeParseJson(row.media_slots_json, {
    frontal: `/assets/store/placeholders/${row.slug}-01.svg`,
    posterior: `/assets/store/placeholders/${row.slug}-02.svg`,
    detalles: `/assets/store/placeholders/${row.slug}-03.svg`,
    en_uso: `/assets/store/placeholders/${row.slug}-04.svg`,
    editorial: `/assets/store/placeholders/${row.slug}-05.svg`,
    is_placeholder: true
  });
  const sizeGuide = safeParseJson(row.size_guide_json, null);
  const statusMeta = PREORDER_STATUSES[row.commercial_status] || PREORDER_STATUSES.COMING_SOON;

  return {
    id: row.id,
    slug: row.slug,
    sku_base: row.sku_base,
    name: row.name,
    collection: row.collection,
    collection_meta: STORE_COLLECTIONS[row.collection] || null,
    short_description: row.short_description || '',
    description: row.description || '',
    price: row.price !== null && row.price !== undefined && row.price !== '' ? Number(row.price) : null,
    currency: row.currency || 'COP',
    commercial_status: row.commercial_status || 'COMING_SOON',
    status_meta: statusMeta,
    badge_label: row.badge_label || statusMeta.badge,
    preorder_open_at: row.preorder_open_at || null,
    preorder_close_at: row.preorder_close_at || null,
    estimated_delivery: row.estimated_delivery || null,
    min_order_qty: Number(row.min_order_qty || 1),
    payment_terms: row.payment_terms || '',
    purchase_terms: row.purchase_terms || '',
    materials: row.materials || '',
    care_instructions: row.care_instructions || '',
    size_guide: sizeGuide,
    media_slots: media,
    is_featured: Boolean(row.is_featured),
    is_new_collection: Boolean(row.is_new_collection),
    sort_order: Number(row.sort_order || 0),
    seo_title: row.seo_title || `${row.name} | FÚTEA Store`,
    seo_description: row.seo_description || row.short_description || '',
    variants: variants.map(v => ({
      id: v.id,
      product_id: v.product_id,
      sku: v.sku,
      color_name: v.color_name,
      color_hex: v.color_hex,
      size: v.size,
      price_override: v.price_override !== null && v.price_override !== undefined ? Number(v.price_override) : null,
      stock_qty: v.stock_qty !== null && v.stock_qty !== undefined ? Number(v.stock_qty) : null,
      is_available: Boolean(v.is_available),
      sort_order: Number(v.sort_order || 0)
    }))
  };
}
