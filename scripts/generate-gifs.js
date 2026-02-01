const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const GIFEncoder = require('gif-encoder-2');
const { createCanvas, loadImage } = require('canvas');

const TEMP_DIR = path.join(__dirname, '..', 'temp_gif_frames');
const OUTPUT_DIR = path.join(__dirname, '..', 'public', 'images', 'tapone');

// Configuración
const GIF_WIDTH = 200;
const GIF_HEIGHT = 130;
const FRAME_DELAY = 120; // ms entre frames (más rápido = más dinámico)
const FRAMES_PER_GIF = 6;

// Categorías
const CATEGORIES = [
  'power', 'sharingan', 'konoha', 'akatsuki', 'jinchuuriki',
  'uchiha', 'fire', 'kage', 'jonin', 'sages'
];

async function createAnimatedGIF(framePaths, outputPath, categoryName) {
  console.log(`  Creando GIF para ${categoryName}...`);
  
  const encoder = new GIFEncoder(GIF_WIDTH, GIF_HEIGHT, 'neuquant', true);
  const canvas = createCanvas(GIF_WIDTH, GIF_HEIGHT);
  const ctx = canvas.getContext('2d');
  
  encoder.setDelay(FRAME_DELAY);
  encoder.setRepeat(0); // 0 = loop infinito
  encoder.setQuality(10); // Menor = mejor calidad
  
  const writeStream = fs.createWriteStream(outputPath);
  encoder.createReadStream().pipe(writeStream);
  
  encoder.start();
  
  for (const framePath of framePaths) {
    try {
      // Convertir a PNG para canvas
      const pngBuffer = await sharp(framePath)
        .resize(GIF_WIDTH, GIF_HEIGHT, { fit: 'cover', position: 'top' })
        .png()
        .toBuffer();
      
      const img = await loadImage(pngBuffer);
      ctx.drawImage(img, 0, 0, GIF_WIDTH, GIF_HEIGHT);
      encoder.addFrame(ctx);
    } catch (err) {
      console.log(`    ⚠️ Error con frame: ${err.message}`);
    }
  }
  
  encoder.finish();
  
  return new Promise((resolve) => {
    writeStream.on('finish', () => {
      const size = fs.statSync(outputPath).size;
      console.log(`  ✅ ${path.basename(outputPath)} (${(size/1024).toFixed(1)}KB)`);
      resolve();
    });
  });
}

async function main() {
  console.log('🎬 Generando GIFs animados para TapOne...\n');
  
  // Verificar que existan las imágenes descargadas
  if (!fs.existsSync(TEMP_DIR)) {
    console.log('❌ No se encontró la carpeta temp_gif_frames');
    console.log('   Ejecuta primero: node scripts/generate-tapone-transitions.js');
    return;
  }
  
  const frameFiles = fs.readdirSync(TEMP_DIR)
    .filter(f => f.startsWith('char_') && (f.endsWith('.png') || f.endsWith('.webp')))
    .map(f => path.join(TEMP_DIR, f));
  
  console.log(`Encontradas ${frameFiles.length} imágenes de personajes\n`);
  
  if (frameFiles.length < FRAMES_PER_GIF) {
    console.log('❌ No hay suficientes imágenes');
    return;
  }
  
  // Crear GIF para cada categoría
  for (let catIdx = 0; catIdx < CATEGORIES.length; catIdx++) {
    const category = CATEGORIES[catIdx];
    
    // Seleccionar frames diferentes para cada categoría
    const startIdx = (catIdx * 3) % frameFiles.length;
    const frames = [];
    for (let i = 0; i < FRAMES_PER_GIF; i++) {
      const idx = (startIdx + i * 2) % frameFiles.length; // Saltar de 2 en 2 para variedad
      frames.push(frameFiles[idx]);
    }
    
    const outputPath = path.join(OUTPUT_DIR, `transition-${category}.gif`);
    await createAnimatedGIF(frames, outputPath, category);
  }
  
  // Crear default-transition.gif
  console.log('\nCreando default-transition.gif...');
  const defaultFrames = frameFiles.slice(0, FRAMES_PER_GIF);
  await createAnimatedGIF(defaultFrames, path.join(OUTPUT_DIR, 'default-transition.gif'), 'default');
  
  console.log('\n🎉 ¡GIFs generados!');
}

main().catch(console.error);
