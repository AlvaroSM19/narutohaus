const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// Cargar datos de personajes
const charactersPath = path.join(__dirname, '..', 'src', 'data', 'characters.json');
const charactersData = JSON.parse(fs.readFileSync(charactersPath, 'utf-8'));
const characters = charactersData.items || charactersData;

// Los 30 personajes más famosos (misma lista que en anime-data.ts)
const FAMOUS_NAMES_30 = [
  'Naruto Uzumaki', 'Sasuke Uchiha', 'Sakura Haruno', 'Kakashi Hatake',
  'Itachi Uchiha', 'Madara Uchiha', 'Obito Uchiha', 'Pain', 'Minato Namikaze',
  'Jiraiya', 'Tsunade', 'Orochimaru', 'Gaara', 'Rock Lee', 'Hinata Hyūga',
  'Neji Hyūga', 'Shikamaru Nara', 'Might Guy', 'Hashirama Senju', 'Tobirama Senju',
  'Killer B', 'Nagato', 'Konan', 'Deidara', 'Sasori', 'Kisame Hoshigaki',
  'Kabuto Yakushi', 'Kurama', 'Ino Yamanaka', 'Temari'
];

const OUTPUT_DIR = path.join(__dirname, '..', 'public', 'images', 'tapone');
const TEMP_DIR = path.join(__dirname, '..', 'temp_gif_frames');

// Categorías de TapOne - cada una tendrá su propio GIF
const CATEGORIES = [
  'power', 'sharingan', 'konoha', 'akatsuki', 'jinchuuriki',
  'uchiha', 'fire', 'kage', 'jonin', 'sages'
];

// Configuración del GIF
const FRAME_WIDTH = 200;
const FRAME_HEIGHT = 130;
const FRAMES_PER_GIF = 6;
const FRAME_DELAY = 150; // ms entre frames

// Descargar imagen desde URL
function downloadImage(url, filepath) {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;
    const file = fs.createWriteStream(filepath);
    
    protocol.get(url, (response) => {
      if (response.statusCode === 301 || response.statusCode === 302) {
        // Seguir redirección
        downloadImage(response.headers.location, filepath).then(resolve).catch(reject);
        return;
      }
      if (response.statusCode !== 200) {
        reject(new Error(`HTTP ${response.statusCode}`));
        return;
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve(filepath);
      });
    }).on('error', (err) => {
      fs.unlink(filepath, () => {});
      reject(err);
    });
  });
}

// Obtener personajes famosos con sus URLs
function getFamousCharacters() {
  const famousSet = new Set(FAMOUS_NAMES_30.map(n => n.toLowerCase()));
  return characters.filter(c => 
    famousSet.has(c.name?.toLowerCase()) && c.images && c.images.length > 0
  ).map(c => ({
    name: c.name,
    imageUrl: c.images[0]
  }));
}

// Crear WebP animado (en lugar de GIF) para mejor calidad
async function createAnimatedWebP(frames, outputPath, categoryIndex) {
  console.log(`  Creando WebP animado con ${frames.length} frames...`);
  
  // Procesar cada frame
  const processedFrames = [];
  for (let i = 0; i < frames.length; i++) {
    const frameBuffer = await sharp(frames[i])
      .resize(FRAME_WIDTH, FRAME_HEIGHT, { fit: 'cover', position: 'top' })
      .webp({ quality: 80 })
      .toBuffer();
    processedFrames.push(frameBuffer);
  }
  
  // Sharp no soporta WebP animado directamente, así que creamos un sprite sheet
  // y usaremos CSS animation en el frontend
  // Por ahora, creamos una imagen estática con el primer frame como fallback
  
  // Crear un collage/sprite de los frames
  const columns = 3;
  const rows = Math.ceil(frames.length / columns);
  const spriteWidth = FRAME_WIDTH * columns;
  const spriteHeight = FRAME_HEIGHT * rows;
  
  const composites = [];
  for (let i = 0; i < frames.length; i++) {
    const col = i % columns;
    const row = Math.floor(i / columns);
    composites.push({
      input: processedFrames[i],
      left: col * FRAME_WIDTH,
      top: row * FRAME_HEIGHT
    });
  }
  
  // Crear sprite sheet
  await sharp({
    create: {
      width: spriteWidth,
      height: spriteHeight,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    }
  })
    .composite(composites)
    .webp({ quality: 85 })
    .toFile(outputPath.replace('.webp', '-sprite.webp'));
  
  // También crear una imagen simple del primer frame como transición
  await sharp(frames[0])
    .resize(FRAME_WIDTH, FRAME_HEIGHT, { fit: 'cover', position: 'top' })
    .webp({ quality: 85 })
    .toFile(outputPath);
  
  console.log(`  ✅ Creado: ${path.basename(outputPath)}`);
}

async function main() {
  console.log('🎬 Generando imágenes de transición para TapOne...\n');
  
  // Crear directorios
  if (!fs.existsSync(TEMP_DIR)) fs.mkdirSync(TEMP_DIR, { recursive: true });
  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  
  const famousChars = getFamousCharacters();
  console.log(`Encontrados ${famousChars.length} personajes famosos con imágenes\n`);
  
  if (famousChars.length < FRAMES_PER_GIF * CATEGORIES.length) {
    console.log('⚠️  No hay suficientes personajes, reutilizando imágenes...');
  }
  
  // Descargar imágenes de personajes
  console.log('📥 Descargando imágenes de personajes...\n');
  const downloadedImages = [];
  
  for (let i = 0; i < Math.min(famousChars.length, 30); i++) {
    const char = famousChars[i];
    const ext = char.imageUrl.includes('.png') ? 'png' : 'webp';
    const localPath = path.join(TEMP_DIR, `char_${i}.${ext}`);
    
    try {
      if (!fs.existsSync(localPath)) {
        await downloadImage(char.imageUrl, localPath);
        console.log(`  ✅ ${char.name}`);
      } else {
        console.log(`  ⏭️  ${char.name} (ya existe)`);
      }
      downloadedImages.push(localPath);
    } catch (err) {
      console.log(`  ❌ ${char.name}: ${err.message}`);
    }
  }
  
  console.log(`\n📸 Descargadas ${downloadedImages.length} imágenes\n`);
  
  if (downloadedImages.length < FRAMES_PER_GIF) {
    console.log('❌ No hay suficientes imágenes descargadas');
    return;
  }
  
  // Crear imagen de transición para cada categoría
  console.log('🎨 Creando imágenes de transición...\n');
  
  for (let catIdx = 0; catIdx < CATEGORIES.length; catIdx++) {
    const category = CATEGORIES[catIdx];
    console.log(`📁 Categoría: ${category}`);
    
    // Seleccionar frames diferentes para cada categoría (rotar el array)
    const startIdx = (catIdx * FRAMES_PER_GIF) % downloadedImages.length;
    const frames = [];
    for (let i = 0; i < FRAMES_PER_GIF; i++) {
      const idx = (startIdx + i) % downloadedImages.length;
      frames.push(downloadedImages[idx]);
    }
    
    const outputPath = path.join(OUTPUT_DIR, `transition-${category}.webp`);
    
    try {
      await createAnimatedWebP(frames, outputPath, catIdx);
    } catch (err) {
      console.log(`  ❌ Error: ${err.message}`);
    }
  }
  
  // Crear también el default-transition.webp con una mezcla
  console.log('\n📁 Creando default-transition.webp...');
  const defaultFrames = downloadedImages.slice(0, FRAMES_PER_GIF);
  await createAnimatedWebP(defaultFrames, path.join(OUTPUT_DIR, 'default-transition.webp'), 0);
  
  console.log('\n🎉 ¡Imágenes de transición generadas!');
  console.log('\nNota: Las imágenes están en /public/images/tapone/');
  
  // Limpiar temp
  // fs.rmSync(TEMP_DIR, { recursive: true, force: true });
}

main().catch(console.error);
