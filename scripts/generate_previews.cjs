const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ffmpeg = 'C:\\Users\\User\\Desktop\\Fútea\\node_modules\\ffmpeg-static\\ffmpeg.exe';
const brainDir = 'C:\\Users\\User\\.gemini\\antigravity-ide\\brain\\0af49acd-b1ef-4682-b3cf-693968aef376';
const brandDir = 'C:\\Users\\User\\Desktop\\Fútea\\public\\assets\\brand';

// Helper to run ffmpeg
function runFFmpeg(args) {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpeg, args);
    let err = '';
    p.stderr.on('data', d => err += d.toString());
    p.on('close', code => {
      if (code === 0) resolve();
      else reject(new Error(err));
    });
  });
}

async function createPreviews() {
  console.log('Generating visual presentation previews...');

  // 1. Browser Tab Mockup with Silver Isotype Favicon
  // Canvas 700x140: Dark browser tab bar
  const tabMockupPath = path.join(brainDir, 'preview_browser_tab.png');
  await runFFmpeg([
    '-y',
    '-f', 'lavfi', '-i', 'color=c=0x181A20:s=760x140',
    '-f', 'lavfi', '-i', 'color=c=0x0D0F14:s=280x44',
    '-i', path.join(brandDir, 'futea-symbol-silver.png'),
    '-filter_complex', `
      [0:v][1:v]overlay=30:48[bg_with_tab];
      [2:v]scale=32:20[icon];
      [bg_with_tab][icon]overlay=46:60,
      drawtext=text='FÚTEA — Sport × Tech':fontcolor=0xFFFFFF:fontsize=15:x=90:y=62,
      drawtext=text='✕':fontcolor=0x888888:fontsize=13:x=280:y=63,
      drawtext=text='VISTA PREVIA DEL ÍCONO DE PESTAÑA (FAVICON)':fontcolor=0x00F0FF:fontsize=12:x=30:y=18
    `,
    '-frames:v', '1',
    tabMockupPath
  ]);
  console.log('Generated preview_browser_tab.png');

  // 2. Ecosystem 4 Color Isotypes Showcase
  // Canvas 840x260: Side by side comparison of the 4 isotypes
  const ecoMockupPath = path.join(brainDir, 'preview_ecosystem_colors.png');
  await runFFmpeg([
    '-y',
    '-f', 'lavfi', '-i', 'color=c=0x0D0F14:s=880x280',
    '-i', path.join(brandDir, 'futea-symbol-silver.png'),
    '-i', path.join(brandDir, 'futea-symbol-gold.png'),
    '-i', path.join(brandDir, 'futea-symbol-cyan.png'),
    '-i', path.join(brandDir, 'futea-symbol-red.png'),
    '-filter_complex', `
      [1:v]scale=150:95[s_silver];
      [2:v]scale=150:95[s_gold];
      [3:v]scale=150:95[s_cyan];
      [4:v]scale=150:95[s_red];
      [0:v][s_silver]overlay=40:70[p1];
      [p1][s_gold]overlay=250:70[p2];
      [p2][s_cyan]overlay=460:70[p3];
      [p3][s_red]overlay=670:70,
      drawtext=text='SISTEMA DE ISOTIPOS POR COLOR OFICIAL':fontcolor=0xCBD5E1:fontsize=13:x=40:y=24,
      drawtext=text='PLATEADO':fontcolor=0xE2E8F0:fontsize=14:x=70:y=180,
      drawtext=text='Marca / Ícono Web':fontcolor=0x94A3B8:fontsize=11:x=52:y=202,
      drawtext=text='DORADO':fontcolor=0xE4C45A:fontsize=14:x=290:y=180,
      drawtext=text='Fútea Score':fontcolor=0x94A3B8:fontsize=11:x=285:y=202,
      drawtext=text='AZUL CIAN':fontcolor=0x00F0FF:fontsize=14:x=495:y=180,
      drawtext=text='Fútea Scout':fontcolor=0x94A3B8:fontsize=11:x=495:y=202,
      drawtext=text='ROJO SPORT':fontcolor=0xFF2A54:fontsize=14:x=700:y=180,
      drawtext=text='Fútea Play':fontcolor=0x94A3B8:fontsize=11:x=710:y=202
    `,
    '-frames:v', '1',
    ecoMockupPath
  ]);
  console.log('Generated preview_ecosystem_colors.png');

  // 3. Header Navbar Mockup:
  // Shows Isotype + Original Logo on the left, and CLEAN Navbar without Fútea Score on the right!
  const headerMockupPath = path.join(brainDir, 'preview_header_navbar.png');
  await runFFmpeg([
    '-y',
    '-f', 'lavfi', '-i', 'color=c=0x080808:s=1000x120',
    '-i', path.join(brandDir, 'futea-symbol-silver.png'),
    '-filter_complex', `
      [1:v]scale=68:43[iso];
      [0:v][iso]overlay=30:38,
      drawtext=text='FÚTEA':fontcolor=0xFFFFFF:fontsize=30:x=112:y=44,
      drawtext=text='SPORT × TECH':fontcolor=0x00F0FF:fontsize=11:x=114:y=76,
      drawtext=text='INICIO':fontcolor=0xFFFFFF:fontsize=13:x=340:y=52,
      drawtext=text='CONTENIDO':fontcolor=0xA0A0A0:fontsize=13:x=430:y=52,
      drawtext=text='TIENDA':fontcolor=0xA0A0A0:fontsize=13:x=550:y=52,
      drawtext=text='CONTACTO':fontcolor=0xA0A0A0:fontsize=13:x=640:y=52,
      drawtext=text='ADMIN 🔒':fontcolor=0xE4C45A:fontsize=13:x=760:y=52,
      drawtext=text='Contratar':fontcolor=0x080808:fontsize=12:x=895:y=52
    `,
    '-frames:v', '1',
    headerMockupPath
  ]);
  console.log('Generated preview_header_navbar.png');

  console.log('All presentation mockups created in brain directory!');
}

createPreviews().catch(err => {
  console.error(err);
  process.exit(1);
});
