const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ffmpeg = 'C:\\Users\\User\\Desktop\\Fútea\\node_modules\\ffmpeg-static\\ffmpeg.exe';
const oldLogoPath = 'C:\\Users\\User\\Desktop\\Fútea\\public\\assets\\brand\\futea-logo-transparent.png';
const silverSymbolPath = 'C:\\Users\\User\\Desktop\\Fútea\\public\\assets\\brand\\futea-symbol-silver.png';
const outLogoPath = 'C:\\Users\\User\\Desktop\\Fútea\\public\\assets\\brand\\futea-logo-transparent.png';
const outSilverLogo = 'C:\\Users\\User\\Desktop\\Fútea\\public\\assets\\brand\\futea-logo-silver.png';

async function run() {
  // 1. Read old logo text
  const textRaw = await getRgba(oldLogoPath);
  const silverRaw = await getRgba(silverSymbolPath);

  // New canvas dimensions: width 780, height 234
  const outW = 780, outH = 234;
  const outBuf = Buffer.alloc(outW * outH * 4);

  // 2. Copy the typography from old logo (x: 167..720) shifted to x: 210..763
  const shiftX = 40;
  for (let y = 0; y < 234; y++) {
    for (let x = 165; x < 744; x++) {
      const srcIdx = (y * 744 + x) * 4;
      const alpha = textRaw[srcIdx + 3];
      if (alpha > 0) {
        const destX = x + shiftX;
        if (destX < outW) {
          const destIdx = (y * outW + destX) * 4;
          outBuf[destIdx] = textRaw[srcIdx];
          outBuf[destIdx + 1] = textRaw[srcIdx + 1];
          outBuf[destIdx + 2] = textRaw[srcIdx + 2];
          outBuf[destIdx + 3] = alpha;
        }
      }
    }
  }

  // 3. Scale and paste the silver symbol into the left area (target width ~ 180, height ~ 114)
  // Silver symbol original: 465 x 294
  const targetW = 180;
  const targetH = Math.round(294 * (targetW / 465)); // ~ 114px
  const startX = 15;
  const startY = Math.round((outH - targetH) / 2) + 2; // vertically centered

  for (let y = 0; y < targetH; y++) {
    for (let x = 0; x < targetW; x++) {
      const srcX = Math.min(464, Math.floor(x * (465 / targetW)));
      const srcY = Math.min(293, Math.floor(y * (294 / targetH)));
      const srcIdx = (srcY * 465 + srcX) * 4;

      const alpha = silverRaw[srcIdx + 3];
      if (alpha > 0) {
        const destX = startX + x;
        const destY = startY + y;
        const destIdx = (destY * outW + destX) * 4;

        // Alpha blend over canvas
        const srcA = alpha / 255;
        const r = silverRaw[srcIdx];
        const g = silverRaw[srcIdx + 1];
        const b = silverRaw[srcIdx + 2];

        outBuf[destIdx] = Math.round(r * srcA + outBuf[destIdx] * (1 - srcA));
        outBuf[destIdx + 1] = Math.round(g * srcA + outBuf[destIdx + 1] * (1 - srcA));
        outBuf[destIdx + 2] = Math.round(b * srcA + outBuf[destIdx + 2] * (1 - srcA));
        outBuf[destIdx + 3] = Math.min(255, outBuf[destIdx + 3] + alpha);
      }
    }
  }

  // Save to outLogoPath and outSilverLogo
  await saveRawToPng(outBuf, outW, outH, outLogoPath);
  await saveRawToPng(outBuf, outW, outH, outSilverLogo);
  console.log('Successfully created composite logos with official silver symbol!');
}

function getRgba(filePath) {
  return new Promise((resolve, reject) => {
    const proc = spawn(ffmpeg, ['-i', filePath, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-']);
    const chunks = [];
    proc.stdout.on('data', c => chunks.push(c));
    proc.on('close', code => {
      if (code === 0) resolve(Buffer.concat(chunks));
      else reject(new Error(`Failed to read ${filePath}`));
    });
  });
}

function saveRawToPng(buf, w, h, outPath) {
  return new Promise((resolve, reject) => {
    const enc = spawn(ffmpeg, [
      '-y',
      '-f', 'rawvideo',
      '-pix_fmt', 'rgba',
      '-s', `${w}x${h}`,
      '-i', '-',
      outPath
    ]);
    enc.stdin.write(buf);
    enc.stdin.end();
    enc.on('close', code => {
      if (code === 0) resolve();
      else reject(new Error(`Failed to save ${outPath}`));
    });
  });
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
