/* ==========================================================================
   FÚTEA STORE — GENERADOR DE PLACEHOLDERS EDITORIALES ARQUITECTÓNICOS (5 SLOTS)
   Genera los 50 slots oficiales (10 productos × 5 vistas: frontal, posterior,
   detalles, en_uso, editorial) + 4 visuales de categoría claramente etiquetados
   como "CONCEPTO · PENDIENTE FOTO OFICIAL" (Sección 9 del Master Prompt).
   ========================================================================== */

const fs = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, '..', 'public', 'assets', 'store', 'placeholders');
fs.mkdirSync(OUT_DIR, { recursive: true });

const SLOTS = [
  { num: '01', key: 'frontal', label: 'VISTA 01 · FRONTAL', angle: 'FRONT ELEVATION' },
  { num: '02', key: 'posterior', label: 'VISTA 02 · POSTERIOR', angle: 'BACK ELEVATION' },
  { num: '03', key: 'detalles', label: 'VISTA 03 · DETALLES', angle: 'TEXTILE & TRIM DETAIL' },
  { num: '04', key: 'en_uso', label: 'VISTA 04 · EN USO', angle: 'ATHLETE FIT STUDY' },
  { num: '05', key: 'editorial', label: 'VISTA 05 · EDITORIAL', angle: 'CAMPAIGN STILL' }
];

const SILHOUETTES = {
  compression: `<path d="M270 280 L345 245 L400 268 L455 245 L530 280 L595 450 L540 470 L500 370 L500 660 L300 660 L300 370 L260 470 L205 450 Z" fill="rgba(255,255,255,0.035)" stroke="#B8B8B8" stroke-width="2.2" stroke-linejoin="round"/><path d="M350 250 Q400 292 450 250" fill="none" stroke="#B99A58" stroke-width="2"/><line x1="305" y1="430" x2="495" y2="430" stroke="rgba(255,255,255,0.14)" stroke-dasharray="5 5"/>`,
  tee: `<path d="M250 285 L340 245 L400 272 L460 245 L550 285 L605 390 L535 425 L505 360 L505 670 L295 670 L295 360 L265 425 L195 390 Z" fill="rgba(255,255,255,0.035)" stroke="#B8B8B8" stroke-width="2.2" stroke-linejoin="round"/><path d="M342 248 Q400 296 458 248" fill="none" stroke="#B99A58" stroke-width="2.2"/>`,
  short: `<path d="M275 290 L525 290 L555 610 L425 610 L400 470 L375 610 L245 610 Z" fill="rgba(255,255,255,0.035)" stroke="#B8B8B8" stroke-width="2.2" stroke-linejoin="round"/><line x1="275" y1="330" x2="525" y2="330" stroke="#B99A58" stroke-width="2"/>`,
  socks: `<path d="M320 260 L410 260 L410 520 L515 585 Q540 605 520 635 Q500 660 455 645 L335 585 Q315 572 318 540 Z" fill="rgba(255,255,255,0.035)" stroke="#B8B8B8" stroke-width="2.2" stroke-linejoin="round"/><line x1="320" y1="305" x2="410" y2="305" stroke="#B99A58" stroke-width="2.5"/><line x1="320" y1="325" x2="410" y2="325" stroke="rgba(255,255,255,0.28)" stroke-width="1.5"/>`,
  jersey: `<path d="M245 280 L338 242 L400 280 L462 242 L555 280 L610 392 L536 426 L508 358 L508 675 L292 675 L292 358 L264 426 L190 392 Z" fill="rgba(255,255,255,0.04)" stroke="#FFFFFF" stroke-width="2.2" stroke-linejoin="round"/><path d="M338 242 L400 296 L462 242" fill="none" stroke="#B99A58" stroke-width="2.5"/><rect x="430" y="345" width="34" height="34" rx="4" fill="none" stroke="#B99A58" stroke-width="1.6"/>`,
  tracksuit: `<path d="M245 265 L340 232 L400 258 L460 232 L555 265 L610 475 L550 492 L505 360 L505 640 L295 640 L295 360 L250 492 L190 475 Z" fill="rgba(255,255,255,0.035)" stroke="#B8B8B8" stroke-width="2.2" stroke-linejoin="round"/><line x1="400" y1="258" x2="400" y2="640" stroke="#B99A58" stroke-width="2"/>`,
  cap: `<path d="M255 470 Q260 325 400 325 Q540 325 545 470 Z" fill="rgba(255,255,255,0.04)" stroke="#B8B8B8" stroke-width="2.2"/><path d="M250 470 Q400 445 595 495 Q570 535 450 515 Q335 495 250 470 Z" fill="rgba(185,154,88,0.12)" stroke="#B99A58" stroke-width="2"/>`,
  bottle: `<rect x="348" y="248" width="104" height="46" rx="10" fill="rgba(185,154,88,0.14)" stroke="#B99A58" stroke-width="2"/><path d="M330 310 Q330 294 352 294 L448 294 Q470 294 470 310 L470 645 Q470 668 446 668 L354 668 Q330 668 330 645 Z" fill="rgba(255,255,255,0.04)" stroke="#B8B8B8" stroke-width="2.2"/>`,
  bag: `<rect x="215" y="360" width="370" height="245" rx="28" fill="rgba(255,255,255,0.04)" stroke="#B8B8B8" stroke-width="2.2"/><path d="M320 360 Q320 278 400 278 Q480 278 480 360" fill="none" stroke="#B99A58" stroke-width="2.5"/><line x1="215" y1="440" x2="585" y2="440" stroke="rgba(255,255,255,0.16)" stroke-width="1.6"/>`,
  towel: `<rect x="275" y="255" width="250" height="420" rx="10" fill="rgba(255,255,255,0.04)" stroke="#B8B8B8" stroke-width="2.2"/><line x1="275" y1="615" x2="525" y2="615" stroke="#B99A58" stroke-width="2.5"/><line x1="275" y1="632" x2="525" y2="632" stroke="rgba(255,255,255,0.22)" stroke-width="1.4"/>`
};

const PRODUCTS = [
  { slug: 'futea-compression', sku: 'FT-PRF-CMP', name: 'FÚTEA COMPRESSION', col: 'PERFORMANCE', icon: 'compression' },
  { slug: 'futea-performance-tee', sku: 'FT-PRF-TEE', name: 'FÚTEA PERFORMANCE TEE', col: 'PERFORMANCE', icon: 'tee' },
  { slug: 'futea-training-short', sku: 'FT-PRF-SHT', name: 'FÚTEA TRAINING SHORT', col: 'PERFORMANCE', icon: 'short' },
  { slug: 'futea-grip-socks', sku: 'FT-PRF-SCK', name: 'FÚTEA GRIP SOCKS', col: 'PERFORMANCE', icon: 'socks' },
  { slug: 'futea-football-jersey', sku: 'FT-FTB-JRS', name: 'FÚTEA FOOTBALL JERSEY', col: 'FOOTBALL', icon: 'jersey' },
  { slug: 'futea-tracksuit', sku: 'FT-LFS-TRK', name: 'FÚTEA TRACKSUIT', col: 'LIFESTYLE', icon: 'tracksuit' },
  { slug: 'futea-cap', sku: 'FT-LFS-CAP', name: 'FÚTEA CAP', col: 'LIFESTYLE', icon: 'cap' },
  { slug: 'futea-bottle', sku: 'FT-ACC-BTL', name: 'FÚTEA BOTTLE', col: 'ACCESSORIES', icon: 'bottle' },
  { slug: 'futea-sport-bag', sku: 'FT-ACC-BAG', name: 'FÚTEA SPORT BAG', col: 'ACCESSORIES', icon: 'bag' },
  { slug: 'futea-sport-towel', sku: 'FT-ACC-TWL', name: 'FÚTEA SPORT TOWEL', col: 'ACCESSORIES', icon: 'towel' }
];

for (const p of PRODUCTS) {
  for (const s of SLOTS) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000" role="img" aria-label="${p.name} — ${s.label} (Placeholder conceptual)">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0A0A0A"/>
      <stop offset="100%" stop-color="#141414"/>
    </linearGradient>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="800" height="1000" fill="url(#bg)"/>
  <rect width="800" height="1000" fill="url(#grid)"/>
  <rect x="28" y="28" width="744" height="944" rx="18" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="1.2"/>
  <path d="M56 76 L92 76 M56 76 L56 112" stroke="#B99A58" stroke-width="2" fill="none"/>
  <path d="M744 924 L708 924 M744 924 L744 888" stroke="#B99A58" stroke-width="2" fill="none"/>

  <!-- Header técnico -->
  <text x="58" y="138" fill="#B99A58" font-family="Oswald, Arial, sans-serif" font-size="18" font-weight="700" letter-spacing="3">${p.col} · ${p.sku}</text>
  <text x="742" y="138" text-anchor="end" fill="#777777" font-family="Oswald, Arial, sans-serif" font-size="16" font-weight="600" letter-spacing="2">SLOT ${s.num} / 05</text>

  <!-- Silueta arquitectónica del producto -->
  <g transform="translate(0, 18)">
    ${SILHOUETTES[p.icon]}
  </g>

  <!-- Pie editorial claramente identificado como placeholder -->
  <rect x="56" y="790" width="688" height="1" fill="rgba(255,255,255,0.12)"/>
  <text x="56" y="838" fill="#FFFFFF" font-family="Satoshi, Arial, sans-serif" font-size="28" font-weight="800" letter-spacing="1">${p.name}</text>
  <text x="56" y="874" fill="#B8B8B8" font-family="Oswald, Arial, sans-serif" font-size="17" font-weight="500" letter-spacing="2.2">${s.label} · ${s.angle}</text>
  <rect x="56" y="896" width="388" height="32" rx="16" fill="rgba(185,154,88,0.12)" stroke="rgba(185,154,88,0.45)" stroke-width="1"/>
  <text x="74" y="917" fill="#B99A58" font-family="Satoshi, Arial, sans-serif" font-size="13" font-weight="700" letter-spacing="1.2">CONCEPTO PROVISIONAL · FOTO OFICIAL EN APROBACIÓN</text>
</svg>`;
    fs.writeFileSync(path.join(OUT_DIR, `${p.slug}-${s.num}.svg`), svg, 'utf8');
  }
}

// 4 Visuales de Categoría (1:1 — 800x800)
const CATS = [
  { key: 'performance', num: '01', name: 'PERFORMANCE', sub: 'COMPRESSION · TEE · SHORT · GRIP SOCKS', icon: 'compression' },
  { key: 'football', num: '02', name: 'FOOTBALL', sub: 'OFFICIAL MATCH JERSEY', icon: 'jersey' },
  { key: 'lifestyle', num: '03', name: 'LIFESTYLE', sub: 'TRACKSUIT · CAP · SPORT × EVERYDAY', icon: 'tracksuit' },
  { key: 'accessories', num: '04', name: 'ACCESSORIES', sub: 'BOTTLE · SPORT BAG · SPORT TOWEL', icon: 'bag' }
];

for (const c of CATS) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800" role="img" aria-label="Colección ${c.name} — FÚTEA Store">
  <defs>
    <linearGradient id="cbg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#070707"/>
      <stop offset="100%" stop-color="#171717"/>
    </linearGradient>
    <pattern id="cgrid" width="36" height="36" patternUnits="userSpaceOnUse">
      <path d="M 36 0 L 0 0 0 36" fill="none" stroke="rgba(255,255,255,0.045)" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="800" height="800" fill="url(#cbg)"/>
  <rect width="800" height="800" fill="url(#cgrid)"/>
  <g transform="translate(0, -70) scale(0.95)" opacity="0.85">
    ${SILHOUETTES[c.icon]}
  </g>
  <rect x="0" y="540" width="800" height="260" fill="rgba(5,5,5,0.82)"/>
  <text x="52" y="618" fill="#B99A58" font-family="Oswald, Arial, sans-serif" font-size="20" font-weight="700" letter-spacing="3">COLECCIÓN ${c.num}</text>
  <text x="52" y="676" fill="#FFFFFF" font-family="Satoshi, Arial, sans-serif" font-size="46" font-weight="900" letter-spacing="2">${c.name}</text>
  <text x="52" y="718" fill="#B8B8B8" font-family="Oswald, Arial, sans-serif" font-size="17" font-weight="500" letter-spacing="2">${c.sub}</text>
</svg>`;
  fs.writeFileSync(path.join(OUT_DIR, `cat-${c.key}.svg`), svg, 'utf8');
}

console.log(`Generated ${PRODUCTS.length * SLOTS.length} product slot placeholders + ${CATS.length} category visuals in ${OUT_DIR}`);
