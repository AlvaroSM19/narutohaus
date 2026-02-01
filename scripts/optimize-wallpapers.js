const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const WALLPAPERS_DIR = path.join(__dirname, '..', 'public', 'images', 'wallpapers');

// Configuración de optimización
const MAX_WIDTH = 1920;  // Full HD
const MAX_HEIGHT = 1080;
const QUALITY = 75;      // Calidad WebP (75 es buen balance)

async function optimizeWallpapers() {
  console.log('🖼️  Optimizando wallpapers...\n');
  
  const files = fs.readdirSync(WALLPAPERS_DIR);
  
  // Filtrar solo wallpapers originales (no thumbs)
  const wallpapers = files.filter(f => 
    f.match(/^wallpaper\d+\.webp$/) && !f.includes('-thumb')
  );
  
  if (wallpapers.length === 0) {
    console.log('❌ No se encontraron wallpapers');
    return;
  }
  
  console.log(`Encontrados ${wallpapers.length} wallpapers:\n`);
  
  let totalBefore = 0;
  let totalAfter = 0;
  
  for (const wallpaper of wallpapers) {
    const inputPath = path.join(WALLPAPERS_DIR, wallpaper);
    const tempPath = path.join(WALLPAPERS_DIR, `temp_${wallpaper}`);
    
    try {
      const originalSize = fs.statSync(inputPath).size;
      totalBefore += originalSize;
      
      // Obtener metadatos de la imagen original
      const metadata = await sharp(inputPath).metadata();
      
      // Redimensionar solo si es más grande que el máximo
      let pipeline = sharp(inputPath);
      
      if (metadata.width > MAX_WIDTH || metadata.height > MAX_HEIGHT) {
        pipeline = pipeline.resize(MAX_WIDTH, MAX_HEIGHT, {
          fit: 'inside',
          withoutEnlargement: true
        });
      }
      
      // Comprimir como WebP
      await pipeline
        .webp({ quality: QUALITY, effort: 6 })
        .toFile(tempPath);
      
      // Reemplazar original con optimizado
      fs.unlinkSync(inputPath);
      fs.renameSync(tempPath, inputPath);
      
      const newSize = fs.statSync(inputPath).size;
      totalAfter += newSize;
      
      const savings = ((1 - newSize / originalSize) * 100).toFixed(1);
      
      console.log(`✅ ${wallpaper}`);
      console.log(`   ${(originalSize / 1024).toFixed(0)}KB → ${(newSize / 1024).toFixed(0)}KB (${savings}% reducido)\n`);
      
    } catch (error) {
      console.log(`❌ Error procesando ${wallpaper}: ${error.message}\n`);
      // Limpiar archivo temporal si existe
      if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
    }
  }
  
  const totalSavings = ((1 - totalAfter / totalBefore) * 100).toFixed(1);
  console.log('━'.repeat(50));
  console.log(`📊 TOTAL: ${(totalBefore / 1024 / 1024).toFixed(1)}MB → ${(totalAfter / 1024 / 1024).toFixed(1)}MB`);
  console.log(`🎉 Ahorro total: ${totalSavings}%`);
}

optimizeWallpapers().catch(console.error);
