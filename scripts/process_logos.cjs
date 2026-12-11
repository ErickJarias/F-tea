const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ffmpeg = 'C:\\Users\\User\\Desktop\\Fútea\\node_modules\\ffmpeg-static\\ffmpeg.exe';
const srcPng = 'C:\\Users\\User\\.gemini\\antigravity-ide\\brain\\0af49acd-b1ef-4682-b3cf-693968aef376\\.user_uploaded\\media_1790985845520.png';
const brandDir = 'C:\\Users\\User\\Desktop\\Fútea\\public\\assets\\brand';

console.log('Extracting raw RGBA from source...');
const proc = spawn(ffmpeg, ['-i', srcPng, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-']);
const chunks = [];
proc.stdout.on('data', c => chunks.push(c));

proc.on('close', () => {
  const src = Buffer.concat(chunks);
  const minX = 260, maxX = 725, minY = 276, maxY = 570;
  const width = maxX - minX;
  const height = maxY - minY;
  console.log(`Target crop dimensions: ${width}x${height}`);

  function makeVariant(colorFn) {
    const out = Buffer.alloc(width * height * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const srcX = minX + x;
        const srcY = minY + y;
        const si = (srcY * 1024 + srcX) * 4;
        const r = src[si], g = src[si+1], b = src[si+2];
        const oi = (y * width + x) * 4;

        // Background distance from [52, 52, 51.5]
        const bgR = 52.0, bgG = 52.0, bgB = 51.5;
        const dr = r - bgR, dg = g - bgG, db = b - bgB;
        const dist = Math.sqrt(dr*dr + dg*dg + db*db);
        const chroma = (r - b);

        let alpha = 0;
        if (dist > 5 && (chroma > 8 || dist > 25)) {
          alpha = Math.min(1.0, (dist - 4) / 28);
          // smoothstep
          alpha = alpha * alpha * (3 - 2 * alpha);
        }

        if (alpha <= 0.01) {
          out[oi] = 0; out[oi+1] = 0; out[oi+2] = 0; out[oi+3] = 0;
          continue;
        }

        // Un-matte to recover pure foreground color
        let fgR = (r - bgR * (1 - alpha)) / alpha;
        let fgG = (g - bgG * (1 - alpha)) / alpha;
        let fgB = (b - bgB * (1 - alpha)) / alpha;
        fgR = Math.max(0, Math.min(255, fgR));
        fgG = Math.max(0, Math.min(255, fgG));
        fgB = Math.max(0, Math.min(255, fgB));

        const [finalR, finalG, finalB] = colorFn(fgR, fgG, fgB);
        out[oi] = Math.round(finalR);
        out[oi+1] = Math.round(finalG);
        out[oi+2] = Math.round(finalB);
        out[oi+3] = Math.round(alpha * 255);
      }
    }
    return out;
  }

  // 1. Gold (Fútea Score / Original)
  const goldBuf = makeVariant((r, g, b) => [r, g, b]);

  // 2. Silver / Chrome (Fútea Master Brand - Plateado)
  const silverBuf = makeVariant((r, g, b) => {
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    // Bright metallic chrome with slight cool blue-white specular highlight
    const base = Math.pow(l / 255, 0.88) * 240 + 15;
    return [
      Math.min(255, base * 0.98),
      Math.min(255, base * 1.00),
      Math.min(255, base * 1.06)
    ];
  });

  // 3. Cyan Tech (Fútea Scout - Azul)
  const cyanBuf = makeVariant((r, g, b) => {
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    const norm = l / 255;
    const spec = Math.pow(norm, 3.5) * 255; // Specular highlights
    return [
      Math.min(255, norm * 15 + spec),
      Math.min(255, norm * 240 + spec),
      Math.min(255, norm * 255 + spec)
    ];
  });

  // 4. Sport Crimson Red (Fútea Play - Rojo)
  const redBuf = makeVariant((r, g, b) => {
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    const norm = l / 255;
    const spec = Math.pow(norm, 3.5) * 255; // Specular highlights
    return [
      Math.min(255, norm * 255 + spec),
      Math.min(255, norm * 45 + spec * 0.7),
      Math.min(255, norm * 75 + spec * 0.8)
    ];
  });

  function savePng(buf, filename) {
    const pOut = path.join(brandDir, filename);
    const enc = spawn(ffmpeg, [
      '-y',
      '-f', 'rawvideo',
      '-pix_fmt', 'rgba',
      '-s', `${width}x${height}`,
      '-i', '-',
      pOut
    ]);
    enc.stdin.write(buf);
    enc.stdin.end();
    enc.on('close', code => {
      console.log(`Saved ${filename} (code ${code})`);
    });
  }

  savePng(goldBuf, 'futea-symbol-gold.png');
  savePng(silverBuf, 'futea-symbol-silver.png');
  savePng(cyanBuf, 'futea-symbol-cyan.png');
  savePng(redBuf, 'futea-symbol-red.png');
});
