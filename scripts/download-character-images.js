// Script para descargar imágenes de personajes de Naruto desde la wiki
// Ejecutar: node scripts/download-character-images.js

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// Cargar datos de personajes
const charactersJson = require('../src/data/characters.json');

// Personajes famosos que queremos descargar (los más importantes para los juegos)
const FAMOUS_NAMES = [
  // Top tier
  'Naruto Uzumaki', 'Sasuke Uchiha', 'Sakura Haruno', 'Kakashi Hatake',
  'Itachi Uchiha', 'Madara Uchiha', 'Obito Uchiha', 'Pain', 'Nagato',
  'Minato Namikaze', 'Jiraiya', 'Tsunade', 'Orochimaru', 'Gaara',
  'Rock Lee', 'Neji Hyūga', 'Hinata Hyūga', 'Shikamaru Nara',
  'Might Guy', 'Killer B', 'Hashirama Senju', 'Tobirama Senju',
  'Hiruzen Sarutobi', 'Deidara', 'Sasori', 'Kisame Hoshigaki',
  'Konan', 'Kabuto Yakushi', 'Kaguya Ōtsutsuki', 'Hagoromo Ōtsutsuki',
  // Supporting
  'Ino Yamanaka', 'Chōji Akimichi', 'Shino Aburame', 'Kiba Inuzuka',
  'Tenten', 'Temari', 'Kankurō', 'Asuma Sarutobi', 'Kurenai Yūhi',
  'Yamato', 'Sai', 'Anko Mitarashi', 'Iruka Umino', 'Konohamaru Sarutobi',
  'Hidan', 'Kakuzu', 'Zetsu', 'Shisui Uchiha', 'Izuna Uchiha',
  'Kushina Uzumaki', 'Zabuza Momochi', 'Haku',
  'Suigetsu Hōzuki', 'Karin', 'Jūgo', 'Danzō Shimura',
  // Kages
  'Ōnoki', 'Mei Terumī', 'Darui', 'Chōjūrō', 'Kurotsuchi',
  'Yagura Karatachi', 'Rasa',
  // Ōtsutsuki & Boruto
  'Momoshiki Ōtsutsuki', 'Toneri Ōtsutsuki', 'Isshiki Ōtsutsuki',
  'Boruto Uzumaki', 'Sarada Uchiha', 'Mitsuki', 'Kawaki',
  // Jinchūriki
  'Utakata', 'Rōshi', 'Han', 'Fū', 'Yugito Nii',
  // Más personajes importantes
  'Chiyo', 'Kimimaro', 'Tayuya', 'Kurama', 'Shukaku',
  'Gamabunta', 'Manda', 'Katsuyu'
];

const OUTPUT_DIR = path.join(__dirname, '..', 'public', 'images', 'characters');

// Crear directorio si no existe
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// Función para descargar imagen con reintentos
async function downloadImage(url, filepath, retries = 3) {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;
    
    const makeRequest = (attemptUrl, attempt) => {
      const req = protocol.get(attemptUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'image/webp,image/png,image/*',
          'Referer': 'https://naruto.fandom.com/'
        },
        timeout: 30000
      }, (response) => {
        // Handle redirects
        if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
          if (attempt < retries) {
            makeRequest(response.headers.location, attempt + 1);
          } else {
            reject(new Error(`Too many redirects`));
          }
          return;
        }
        
        if (response.statusCode !== 200) {
          if (attempt < retries) {
            setTimeout(() => makeRequest(attemptUrl, attempt + 1), 1000);
          } else {
            reject(new Error(`HTTP ${response.statusCode}`));
          }
          return;
        }
        
        const chunks = [];
        response.on('data', chunk => chunks.push(chunk));
        response.on('end', () => {
          const buffer = Buffer.concat(chunks);
          if (buffer.length < 1000) {
            reject(new Error('Image too small'));
            return;
          }
          fs.writeFileSync(filepath, buffer);
          resolve(buffer.length);
        });
        response.on('error', reject);
      });
      
      req.on('error', (err) => {
        if (attempt < retries) {
          setTimeout(() => makeRequest(attemptUrl, attempt + 1), 1000);
        } else {
          reject(err);
        }
      });
      
      req.on('timeout', () => {
        req.destroy();
        if (attempt < retries) {
          setTimeout(() => makeRequest(attemptUrl, attempt + 1), 1000);
        } else {
          reject(new Error('Timeout'));
        }
      });
    };
    
    makeRequest(url, 0);
  });
}

// Función para obtener URL de imagen válida
function getImageUrl(images) {
  if (!images || images.length === 0) return null;
  
  // Preferir la primera imagen
  let url = images[0];
  
  // Limpiar URL de Fandom/Wikia
  // Formato: https://static.wikia.nocookie.net/naruto/images/X/XX/Filename.png
  // Necesitamos agregar revision para obtener la imagen real
  if (url.includes('static.wikia.nocookie.net')) {
    // Quitar cualquier parámetro de revisión existente
    url = url.split('/revision/')[0];
    // Agregar parámetros para obtener imagen a tamaño razonable
    url = url + '/revision/latest?cb=20231001000000';
  }
  
  return url;
}

async function main() {
  console.log('🎌 Descargando imágenes de personajes de Naruto...\n');
  
  const characters = charactersJson.items;
  let downloaded = 0;
  let failed = 0;
  let skipped = 0;
  
  // Filtrar personajes famosos
  const famousChars = characters.filter(char => {
    return FAMOUS_NAMES.some(name => 
      char.name.toLowerCase() === name.toLowerCase() ||
      char.name.toLowerCase().includes(name.toLowerCase())
    );
  });
  
  console.log(`📋 Encontrados ${famousChars.length} personajes famosos para descargar\n`);
  
  for (const char of famousChars) {
    const filename = `${char.id}.webp`;
    const filepath = path.join(OUTPUT_DIR, filename);
    
    // Saltar si ya existe
    if (fs.existsSync(filepath)) {
      const stats = fs.statSync(filepath);
      if (stats.size > 1000) {
        console.log(`⏭️  ${char.name} - ya existe`);
        skipped++;
        continue;
      }
    }
    
    const imageUrl = getImageUrl(char.images);
    if (!imageUrl) {
      console.log(`❌ ${char.name} - sin imagen disponible`);
      failed++;
      continue;
    }
    
    try {
      const size = await downloadImage(imageUrl, filepath);
      console.log(`✅ ${char.name} - ${(size / 1024).toFixed(1)}KB`);
      downloaded++;
      
      // Pequeña pausa para no sobrecargar el servidor
      await new Promise(r => setTimeout(r, 200));
    } catch (err) {
      console.log(`❌ ${char.name} - ${err.message}`);
      failed++;
    }
  }
  
  console.log(`\n📊 Resumen:`);
  console.log(`   ✅ Descargadas: ${downloaded}`);
  console.log(`   ⏭️  Existentes: ${skipped}`);
  console.log(`   ❌ Fallidas: ${failed}`);
  console.log(`\n📁 Imágenes guardadas en: ${OUTPUT_DIR}`);
}

main().catch(console.error);
