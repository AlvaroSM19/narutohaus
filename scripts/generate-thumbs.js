const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const WALLPAPERS_DIR = path.join(__dirname, '..', 'public', 'images', 'wallpapers');
const THUMB_WIDTH = 300;
const THUMB_HEIGHT = 200;

async function generateThumbnails() {
  console.log('📸 Generando thumbnails de wallpapers...\n');
  
  const files = fs.readdirSync(WALLPAPERS_DIR);
  
  // Filtrar solo wallpapers originales (no thumbs)
  const wallpapers = files.filter(f => 
    f.match(/^wallpaper\d+\.webp$/) && !f.includes('-thumb')
  );
  
  if (wallpapers.length === 0) {
    console.log('❌ No se encontraron wallpapers (wallpaper1.webp, wallpaper2.webp, etc.)');
    return;
  }
  
  console.log(`Encontrados ${wallpapers.length} wallpapers:\n`);
  
  for (const wallpaper of wallpapers) {
    const inputPath = path.join(WALLPAPERS_DIR, wallpaper);
    const thumbName = wallpaper.replace('.webp', '-thumb.webp');
    const outputPath = path.join(WALLPAPERS_DIR, thumbName);
    
    try {
      await sharp(inputPath)
        .resize(THUMB_WIDTH, THUMB_HEIGHT, {
          fit: 'cover',
          position: 'center'
        })
        .webp({ quality: 80 })
        .toFile(outputPath);
      
      const originalSize = fs.statSync(inputPath).size;
      const thumbSize = fs.statSync(outputPath).size;
      
      console.log(`✅ ${wallpaper} → ${thumbName}`);
      console.log(`   Original: ${(originalSize / 1024).toFixed(1)}KB → Thumb: ${(thumbSize / 1024).toFixed(1)}KB\n`);
    } catch (error) {
      console.log(`❌ Error procesando ${wallpaper}: ${error.message}\n`);
    }
  }
  
  console.log('🎉 ¡Thumbnails generados!');
}

generateThumbnails().catch(console.error);
