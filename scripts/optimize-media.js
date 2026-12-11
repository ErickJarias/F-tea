import { execSync } from 'child_process';
import ffmpegPath from 'ffmpeg-static';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const imagesInDir = path.join(rootDir, 'images');
const imagesOutDir = path.join(rootDir, 'public', 'assets', 'images');
const videoOutDir = path.join(rootDir, 'public', 'assets', 'video');

if (!fs.existsSync(imagesOutDir)) fs.mkdirSync(imagesOutDir, { recursive: true });
if (!fs.existsSync(videoOutDir)) fs.mkdirSync(videoOutDir, { recursive: true });

async function processPhotos() {
  console.log('--- 1. Procesando y Optimizando Fotografías Reales a WebP ---');
  
  const photoTasks = [
    { source: 'IMG_3343.JPG', output: 'hero-poster.webp', width: 1400, height: 850, quality: 80 },
    { source: 'IMG_3345.JPG', output: 'showcase-1.webp', width: 960, height: 600, quality: 80 },
    { source: 'IMG_3347.JPG', output: 'showcase-2.webp', width: 960, height: 600, quality: 80 },
    { source: 'IMG_3350.JPG', output: 'showcase-3.webp', width: 960, height: 600, quality: 80 },
    { source: 'IMG_1258.JPG', output: 'showcase-4.webp', width: 960, height: 600, quality: 80 },
    { source: 'IMG_1273.JPG', output: 'showcase-5.webp', width: 960, height: 600, quality: 80 }
  ];

  for (const task of photoTasks) {
    const srcPath = path.join(imagesInDir, task.source);
    const destPath = path.join(imagesOutDir, task.output);

    if (fs.existsSync(srcPath)) {
      try {
        await sharp(srcPath)
          .resize(task.width, task.height, { fit: 'cover', position: 'center' })
          .webp({ quality: task.quality })
          .toFile(destPath);
        const stats = fs.statSync(destPath);
        console.log(`✓ Foto lista: ${task.output} (${Math.round(stats.size / 1024)} KB)`);
      } catch (err) {
        console.error(`Error en ${task.source}:`, err.message);
      }
    } else {
      console.log(`No encontrado: ${task.source}`);
    }
  }
}

function processVideo() {
  console.log('--- 2. Extrayendo y Comprimiendo Video Hero en Loop ---');
  const videoSrc = path.join(imagesInDir, 'CucutaFutsalvsSantander.mp4');
  const videoOut = path.join(videoOutDir, 'hero-ambient.mp4');
  const reelOut = path.join(videoOutDir, 'futea-reel.mp4');

  if (fs.existsSync(videoSrc)) {
    try {
      // 1. Video corto ambiental en loop (8 seg, 1280x720, sin audio, alta compresión < 2 MB)
      console.log('Generando hero-ambient.mp4...');
      const ambientCmd = `"${ffmpegPath}" -y -ss 00:00:20 -i "${videoSrc}" -t 8 -vf "scale=1280:-2" -c:v libx264 -preset fast -crf 27 -an -movflags +faststart "${videoOut}"`;
      execSync(ambientCmd, { stdio: 'inherit' });
      const statsAmb = fs.statSync(videoOut);
      console.log(`✓ Video ambient listo: hero-ambient.mp4 (${(statsAmb.size / (1024 * 1024)).toFixed(2)} MB)`);

      // 2. Video Reel Deportivo para modal (16 seg con audio)
      console.log('Generando futea-reel.mp4...');
      const reelCmd = `"${ffmpegPath}" -y -ss 00:00:15 -i "${videoSrc}" -t 16 -vf "scale=1280:-2" -c:v libx264 -preset fast -crf 26 -c:a aac -b:a 128k -movflags +faststart "${reelOut}"`;
      execSync(reelCmd, { stdio: 'inherit' });
      const statsReel = fs.statSync(reelOut);
      console.log(`✓ Video reel listo: futea-reel.mp4 (${(statsReel.size / (1024 * 1024)).toFixed(2)} MB)`);
    } catch (e) {
      console.error('Error procesando video:', e.message);
    }
  } else {
    console.log('Archivo de video CucutaFutsalvsSantander.mp4 no encontrado en images/');
  }
}

async function run() {
  await processPhotos();
  processVideo();
  console.log('--- Todo el procesamiento multimedia ha culminado con éxito ---');
}

run();
