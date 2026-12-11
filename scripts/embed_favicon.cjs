const fs = require('fs');

const buf = fs.readFileSync('public/assets/brand/futea-symbol-silver.png');
const b64 = buf.toString('base64');
const dataUri = 'data:image/png;base64,' + b64;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <!-- Base Negro Grafito (#080808) -->
  <rect width="64" height="64" rx="14" fill="#080808"/>
  <rect width="62" height="62" x="1" y="1" rx="13" stroke="rgba(226, 232, 240, 0.28)" stroke-width="1.2"/>
  
  <!-- Isotipo Oficial FÚTEA (Plateado / Chrome) en base64 independiente -->
  <image href="${dataUri}" x="7" y="15" width="50" height="34"/>
</svg>
`;

fs.writeFileSync('public/favicon.svg', svg);
console.log('Successfully created standalone self-contained public/favicon.svg');
