/**
 * Script para generar characters.json para NarutoHaus
 * Procesa los datos de dattebayo_dump y los convierte al formato del juego
 * 
 * Ejecutar: node scripts/generate-naruto-characters.js
 */

const fs = require('fs');
const path = require('path');

// Cargar datos de la base de datos de Naruto
const dataPath = path.join(__dirname, '../../dattebayo_dump');
const charactersRaw = JSON.parse(fs.readFileSync(path.join(dataPath, 'characters.json'), 'utf8'));
const clansRaw = JSON.parse(fs.readFileSync(path.join(dataPath, 'clans.json'), 'utf8'));
const villagesRaw = JSON.parse(fs.readFileSync(path.join(dataPath, 'villages.json'), 'utf8'));
const teamsRaw = JSON.parse(fs.readFileSync(path.join(dataPath, 'teams.json'), 'utf8'));
const kekkeiGenkaiRaw = JSON.parse(fs.readFileSync(path.join(dataPath, 'kekkei_genkai.json'), 'utf8'));
const akatsukiRaw = JSON.parse(fs.readFileSync(path.join(dataPath, 'akatsuki.json'), 'utf8'));
const tailedBeastsRaw = JSON.parse(fs.readFileSync(path.join(dataPath, 'tailed_beasts.json'), 'utf8'));

// Crear mapas de lookup
const clanMap = {};
clansRaw.items.forEach(clan => {
  clan.characters.forEach(charId => {
    clanMap[charId] = clan.name;
  });
});

const villageMap = {};
villagesRaw.items.forEach(village => {
  village.characters.forEach(charId => {
    if (!villageMap[charId]) villageMap[charId] = [];
    villageMap[charId].push(village.name);
  });
});

const teamMap = {};
teamsRaw.items.forEach(team => {
  // Limpiar nombre del equipo
  const cleanName = team.name.replace(/\s*\(Anime only\)/gi, '').trim();
  team.characters.forEach(charId => {
    if (!teamMap[charId]) teamMap[charId] = [];
    if (!teamMap[charId].includes(cleanName)) {
      teamMap[charId].push(cleanName);
    }
  });
});

const kekkeiMap = {};
kekkeiGenkaiRaw.items.forEach(kg => {
  kg.characters.forEach(charId => {
    if (!kekkeiMap[charId]) kekkeiMap[charId] = [];
    kekkeiMap[charId].push(kg.name);
  });
});

// Personajes de Akatsuki
const akatsukiMembers = new Set();
akatsukiRaw.items.forEach(member => {
  akatsukiMembers.add(member.id);
});

// Jinchuuriki por beast
const jinchuurikiMap = {};
tailedBeastsRaw.items.forEach(beast => {
  if (beast.characters) {
    beast.characters.forEach(charId => {
      jinchuurikiMap[charId] = beast.name;
    });
  }
});

// Personajes principales a incluir (los más conocidos para los juegos)
const MAIN_CHARACTERS = [
  'Naruto Uzumaki', 'Sasuke Uchiha', 'Sakura Haruno', 'Kakashi Hatake',
  'Itachi Uchiha', 'Obito Uchiha', 'Madara Uchiha', 'Hashirama Senju',
  'Tobirama Senju', 'Hiruzen Sarutobi', 'Minato Namikaze', 'Jiraiya',
  'Tsunade', 'Orochimaru', 'Hinata Hyūga', 'Neji Hyūga', 'Rock Lee',
  'Might Guy', 'Shikamaru Nara', 'Ino Yamanaka', 'Chōji Akimichi',
  'Kiba Inuzuka', 'Shino Aburame', 'Tenten', 'Gaara', 'Temari',
  'Kankurō', 'Pain', 'Nagato', 'Konan', 'Deidara', 'Sasori',
  'Hidan', 'Kakuzu', 'Kisame Hoshigaki', 'Zetsu', 'Killer B',
  'Ay', 'Mei Terumī', 'Ōnoki', 'Kabuto Yakushi', 'Kaguya Ōtsutsuki',
  'Asuma Sarutobi', 'Kurenai Yūhi', 'Yamato', 'Sai', 'Shisui Uchiha',
  'Danzō Shimura', 'Hanabi Hyūga', 'Iruka Umino', 'Anko Mitarashi',
  'Zabuza Momochi', 'Haku', 'Suigetsu Hōzuki', 'Karin', 'Jūgo',
  'Boruto Uzumaki', 'Sarada Uchiha', 'Mitsuki', 'Kawaki',
  'Konohamaru Sarutobi', 'Hiashi Hyūga', 'Fugaku Uchiha', 'Mikoto Uchiha',
  'Kushina Uzumaki', 'Himawari Uzumaki', 'Hagoromo Ōtsutsuki',
  'Indra Ōtsutsuki', 'Ashura Ōtsutsuki', 'Hamura Ōtsutsuki',
  'Toneri Ōtsutsuki', 'Momoshiki Ōtsutsuki', 'Kinshiki Ōtsutsuki',
  'Isshiki Ōtsutsuki', 'Jigen', 'Delta', 'Boro', 'Code',
  'Ao', 'Chōjūrō', 'Darui', 'C', 'Omoi', 'Karui', 'Samui',
  'Kurotsuchi', 'Akatsuchi', 'Chōza Akimichi', 'Inoichi Yamanaka',
  'Shikaku Nara', 'Shibi Aburame', 'Tsume Inuzuka', 'Hana Inuzuka',
  'Kurama', 'Gamabunta', 'Katsuyu', 'Manda', 'Enma',
  'Tobi', 'White Zetsu', 'Black Zetsu', 'Spiral Zetsu',
  'Izuna Uchiha', 'Kagami Uchiha', 'Tekka Uchiha',
  'Nawaki', 'Dan Katō', 'Chiyo', 'Ebizō', 'Baki',
  'Genma Shiranui', 'Raidō Namiashi', 'Ibiki Morino', 'Hayate Gekkō',
  'Yugao Uzuki', 'Shizune', 'Tonton', 'Akamaru', 'Pakkun',
  'Kimimaro', 'Tayuya', 'Kidōmaru', 'Sakon', 'Jirōbō',
  'Dosu Kinuta', 'Zaku Abumi', 'Kin Tsuchi',
  'Kabuto Yakushi', 'Orochimaru', 'Manda II',
  'Utakata', 'Yagura Karatachi', 'Rōshi', 'Han', 'Fū',
  'Yugito Nii', 'Gaara', 'Killer B', 'Naruto Uzumaki',
  'Mifune', 'Hanzō', 'Chiyo', 'Pakura', 'Gari',
  'Torune Aburame', 'Fū Yamanaka', 'Shin Aburame',
  'Menma Uzumaki', 'Toneri Ōtsutsuki', 'Hamura Ōtsutsuki'
];

// Función para extraer rango ninja
function extractRank(char) {
  if (!char.rank || !char.rank.ninjaRank) return 'Unknown';
  const rankData = char.rank.ninjaRank;
  
  // Priorizar el rango más alto
  const allRanks = Object.values(rankData).filter(r => r);
  
  if (allRanks.some(r => r.includes('Kage'))) return 'Kage';
  if (allRanks.some(r => r.includes('Jōnin') || r.includes('Jonin'))) return 'Jōnin';
  if (allRanks.some(r => r.includes('Chūnin') || r.includes('Chunin'))) return 'Chūnin';
  if (allRanks.some(r => r.includes('Genin'))) return 'Genin';
  if (allRanks.some(r => r.includes('Academy'))) return 'Academy Student';
  
  return 'Unknown';
}

// Función para extraer tipos de chakra (naturaleza)
function extractChakraNatures(natureType) {
  if (!natureType || !Array.isArray(natureType)) return [];
  
  const natures = [];
  const natureMapping = {
    'Fire': 'Fire',
    'Wind': 'Wind', 
    'Lightning': 'Lightning',
    'Earth': 'Earth',
    'Water': 'Water',
    'Yin': 'Yin',
    'Yang': 'Yang',
    'Yin–Yang': 'Yin-Yang'
  };
  
  natureType.forEach(n => {
    if (!n) return;
    const cleanName = n.replace(/\s*\(.*\)/g, '').replace(' Release', '');
    if (natureMapping[cleanName]) {
      natures.push(natureMapping[cleanName]);
    }
  });
  
  return [...new Set(natures)];
}

// Función para extraer clasificaciones especiales
function extractClassifications(personal) {
  if (!personal || !personal.classification) return [];
  
  const classifications = Array.isArray(personal.classification) 
    ? personal.classification 
    : [personal.classification];
    
  return classifications.filter(c => c && typeof c === 'string');
}

// Función para generar ID del personaje
function generateCharacterId(name) {
  return 'nr-' + name.toLowerCase()
    .replace(/ū/g, 'u')
    .replace(/ō/g, 'o')
    .replace(/ā/g, 'a')
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

// Normalizar nombre de aldea
function normalizeVillage(village) {
  if (!village) return 'Unknown';
  
  const villageStr = String(village);
  
  // Mapeo directo de nombres completos
  const villageMapping = {
    'Konohagakure': 'Konoha',
    'Sunagakure': 'Suna',
    'Kirigakure': 'Kiri',
    'Kumogakure': 'Kumo',
    'Iwagakure': 'Iwa',
    'Amegakure': 'Ame',
    'Otogakure': 'Oto',
    'Takigakure': 'Taki',
    'Kusagakure': 'Kusa',
    'Yugakure': 'Yu',
    'Hoshigakure': 'Hoshi',
    'Tanigakure': 'Tani',
    'Shimogakure': 'Shimo',
    'Uzushiogakure': 'Uzushio',
    'Ishigakure': 'Ishi',
    'Moyagakure': 'Moya',
  };
  
  // Buscar coincidencia directa
  for (const [full, short] of Object.entries(villageMapping)) {
    if (villageStr.includes(full)) return short;
  }
  
  // Si contiene 'gakure', extraer la parte anterior
  if (villageStr.includes('gakure')) {
    const match = villageStr.match(/(\w+)gakure/);
    if (match) return match[1];
  }
  
  // Casos especiales
  if (villageStr.includes('Land of')) return villageStr.replace('Land of ', '');
  if (villageStr === 'Unknown' || !villageStr.trim()) return 'Unknown';
  
  return villageStr;
}

// Estimar nivel de poder (1-100) basado en varios factores
function estimatePowerLevel(char) {
  let power = 30; // base
  const name = char.name;
  
  // Dioses y Ōtsutsuki
  if (name.includes('Kaguya')) power = 100;
  if (name.includes('Hagoromo') || name.includes('Sage of Six')) power = 99;
  if (name.includes('Isshiki')) power = 98;
  if (name.includes('Momoshiki')) power = 95;
  if (name.includes('Hamura')) power = 94;
  if (name.includes('Toneri')) power = 80;
  
  // Protagonistas máximo poder
  if (name === 'Naruto Uzumaki') power = 97;
  if (name === 'Sasuke Uchiha') power = 96;
  
  // Hokages y legendarios
  if (name.includes('Hashirama Senju')) power = 95;
  if (name.includes('Madara Uchiha')) power = 96;
  if (name.includes('Minato Namikaze')) power = 92;
  if (name.includes('Tobirama Senju')) power = 90;
  if (name.includes('Hiruzen Sarutobi')) power = 88;
  
  // Uchiha poderosos
  if (name.includes('Itachi Uchiha')) power = 91;
  if (name.includes('Obito Uchiha')) power = 93;
  if (name.includes('Shisui Uchiha')) power = 85;
  
  // Sannin
  if (name === 'Jiraiya') power = 87;
  if (name === 'Tsunade') power = 85;
  if (name === 'Orochimaru') power = 88;
  
  // Akatsuki
  if (name.includes('Pain') || name.includes('Nagato')) power = 90;
  if (name.includes('Konan')) power = 75;
  if (name.includes('Kisame')) power = 82;
  if (name.includes('Deidara')) power = 78;
  if (name.includes('Sasori')) power = 80;
  if (name.includes('Hidan')) power = 72;
  if (name.includes('Kakuzu')) power = 78;
  if (akatsukiMembers.has(char.id)) power = Math.max(power, 75);
  
  // Otros notables
  if (name.includes('Kakashi')) power = 84;
  if (name.includes('Might Guy')) power = 89;
  if (name.includes('Rock Lee')) power = 70;
  if (name.includes('Gaara')) power = 83;
  if (name.includes('Killer B')) power = 86;
  
  // Kage de otras aldeas
  if (name.includes('Ay') || name.includes('Raikage')) power = Math.max(power, 84);
  if (name.includes('Ōnoki') || name.includes('Tsuchikage')) power = Math.max(power, 82);
  if (name.includes('Mei Terumī')) power = Math.max(power, 80);
  
  // Boruto era
  if (name.includes('Kawaki')) power = 85;
  if (name.includes('Boruto Uzumaki')) power = 75;
  if (name === 'Jigen') power = 94;
  if (name === 'Code') power = 88;
  if (name === 'Delta') power = 78;
  
  // Kekkei Genkai aumenta poder
  const kg = kekkeiMap[char.id] || [];
  if (kg.includes('Rinnegan')) power = Math.max(power, 90);
  if (kg.some(k => k.includes('Mangekyō'))) power = Math.max(power, 80);
  if (kg.includes('Sharingan')) power = Math.max(power, 65);
  if (kg.includes('Byakugan')) power = Math.max(power, 60);
  if (kg.includes('Wood Release')) power = Math.max(power, 85);
  
  // Jinchuuriki
  if (jinchuurikiMap[char.id]) power = Math.max(power, 80);
  
  // Clasificaciones
  const classifications = extractClassifications(char.personal);
  if (classifications.some(c => c && c.includes('Jinchūriki'))) power = Math.max(power, 80);
  if (classifications.some(c => c && c.includes('Sage'))) power = Math.max(power, 75);
  if (classifications.some(c => c && c.includes('Kage'))) power = Math.max(power, 78);
  
  return Math.min(100, power);
}

// Determinar equipo principal
function getMainTeam(charId, personal) {
  const teams = teamMap[charId] || [];
  
  // Priorizar equipos importantes
  const priorityTeams = ['Team 7', 'Team Kakashi', 'Team 8', 'Team 10', 'Team Guy', 
                         'Akatsuki', 'Taka', 'Sound Four', 'Kara'];
  
  for (const pt of priorityTeams) {
    if (teams.some(t => t.includes(pt))) {
      return pt;
    }
  }
  
  // Si no, usar el primero que no sea "genérico"
  const filtered = teams.filter(t => 
    !t.includes('Allied') && 
    !t.includes('Shinobi Forces') &&
    !t.includes('Division')
  );
  
  return filtered[0] || teams[0] || null;
}

// Procesar personajes
const processedCharacters = [];
const seenIds = new Set();

charactersRaw.items.forEach(char => {
  if (!char.name) return;
  
  // Filtrar solo personajes principales o con suficiente información
  const isMainChar = MAIN_CHARACTERS.some(mc => {
    const mcLower = mc.toLowerCase();
    const charLower = char.name.toLowerCase();
    return charLower.includes(mcLower) || mcLower.includes(charLower);
  });
  
  // Solo incluir personajes con imagen y datos suficientes
  if (!char.images || char.images.length === 0) return;
  if (!isMainChar && (!char.jutsu || char.jutsu.length < 2)) return;
  
  const id = generateCharacterId(char.name);
  
  // Evitar duplicados
  if (seenIds.has(id)) return;
  seenIds.add(id);
  
  const rawVillage = villageMap[char.id]?.[0] || char.personal?.affiliation?.[0] || 'Unknown';
  const village = normalizeVillage(rawVillage);
  const clan = clanMap[char.id] || char.personal?.clan || null;
  const team = getMainTeam(char.id, char.personal);
  const kekkeiGenkai = kekkeiMap[char.id] || char.personal?.kekkeiGenkai || [];
  const rank = extractRank(char);
  const chakraNatures = extractChakraNatures(char.natureType);
  const classifications = extractClassifications(char.personal);
  const powerLevel = estimatePowerLevel(char);
  const isJinchuuriki = !!jinchuurikiMap[char.id] || classifications.some(c => c && c.includes('Jinchūriki'));
  const isSage = classifications.some(c => c && c.includes('Sage'));
  const isAkatsuki = akatsukiMembers.has(char.id);
  
  const processed = {
    id,
    name: char.name,
    imageUrl: `/images/characters/${id}.webp`,
    village,
    clan,
    team,
    kekkeiGenkai: [...new Set(kekkeiGenkai)].slice(0, 3),
    chakraNatures,
    rank,
    powerLevel,
    classifications,
    isJinchuuriki,
    isSage,
    isAkatsuki,
    features: []
  };
  
  // Agregar características para filtros
  if (char.personal?.sex === 'Female') processed.features.push('female');
  if (kekkeiGenkai.some(k => k.includes('Sharingan'))) processed.features.push('sharingan');
  if (kekkeiGenkai.some(k => k.includes('Byakugan'))) processed.features.push('byakugan');
  if (kekkeiGenkai.some(k => k.includes('Rinnegan'))) processed.features.push('rinnegan');
  if (isJinchuuriki) processed.features.push('jinchuuriki');
  if (isSage) processed.features.push('sage');
  if (isAkatsuki) processed.features.push('akatsuki');
  if (clan === 'Uchiha') processed.features.push('uchiha');
  if (clan === 'Hyūga' || clan === 'Hyuga') processed.features.push('hyuga');
  if (clan === 'Uzumaki') processed.features.push('uzumaki');
  if (clan === 'Senju') processed.features.push('senju');
  if (clan === 'Ōtsutsuki') processed.features.push('otsutsuki');
  
  processedCharacters.push(processed);
});

// Ordenar por nivel de poder (descendente)
processedCharacters.sort((a, b) => b.powerLevel - a.powerLevel);

// Tomar los top 200 personajes
const finalCharacters = processedCharacters.slice(0, 200);

// Guardar archivo
const outputPath = path.join(__dirname, '../src/lib/naruto-data.json');
fs.writeFileSync(outputPath, JSON.stringify(finalCharacters, null, 2));

console.log(`✅ Generados ${finalCharacters.length} personajes`);
console.log('📁 Archivo guardado en:', outputPath);

// Estadísticas
const villages = [...new Set(finalCharacters.map(c => c.village))];
const clans = [...new Set(finalCharacters.map(c => c.clan).filter(Boolean))];
const ranks = [...new Set(finalCharacters.map(c => c.rank))];

console.log('\n📊 Estadísticas:');
console.log(`   Aldeas: ${villages.length} - ${villages.slice(0, 5).join(', ')}...`);
console.log(`   Clanes: ${clans.length} - ${clans.slice(0, 5).join(', ')}...`);
console.log(`   Rangos: ${ranks.join(', ')}`);
console.log(`   Jinchuuriki: ${finalCharacters.filter(c => c.isJinchuuriki).length}`);
console.log(`   Akatsuki: ${finalCharacters.filter(c => c.isAkatsuki).length}`);
console.log(`   Sages: ${finalCharacters.filter(c => c.isSage).length}`);

// Generar lista de imágenes necesarias
const imagesNeeded = finalCharacters.map(c => c.imageUrl.replace('/images/characters/', ''));
const imagesReport = `# IMÁGENES NECESARIAS PARA NARUTOHAUS

## Personajes (${imagesNeeded.length} imágenes)
Ubicación: \`public/images/characters/\`

${imagesNeeded.map(img => `- ${img}`).join('\n')}

## Wallpapers
Ubicación: \`public/images/wallpapers/\`

- nr-konoha-bg.webp (fondo aldea de la hoja)
- nr-characters.webp (montaje personajes)
- nr-logo.webp (logo Naruto)
- nr-naruto1.webp (Naruto pose 1)
- nr-naruto2.webp (Naruto pose 2)
- nr-sasuke1.webp (Sasuke pose)
- nr-hokage.webp (monumento Hokage)
- nr-akatsuki.webp (fondo Akatsuki)

## TapOne Categories
Ubicación: \`public/images/tapone/\`

### chakra-nature/
- nr-t1-fire.webp
- nr-t1-wind.webp
- nr-t1-lightning.webp
- nr-t1-earth.webp
- nr-t1-water.webp
- nr-t1-yin.webp
- nr-t1-yang.webp
- nr-t1-yinyang.webp

### kekkei-genkai/
- nr-t1-sharingan.webp
- nr-t1-mangekyo.webp
- nr-t1-rinnegan.webp
- nr-t1-byakugan.webp
- nr-t1-woodrelease.webp
- nr-t1-lavarelease.webp
- nr-t1-icerelease.webp
- nr-t1-boilrelease.webp
- nr-t1-dustrelease.webp

### village/
- nr-t1-konoha.webp
- nr-t1-suna.webp
- nr-t1-kiri.webp
- nr-t1-kumo.webp
- nr-t1-iwa.webp
- nr-t1-oto.webp
- nr-t1-ame.webp
- nr-t1-akatsuki.webp

### clan/
- nr-t1-uchiha.webp
- nr-t1-hyuga.webp
- nr-t1-uzumaki.webp
- nr-t1-senju.webp
- nr-t1-nara.webp
- nr-t1-akimichi.webp
- nr-t1-yamanaka.webp
- nr-t1-inuzuka.webp
- nr-t1-aburame.webp

### bijuu/
- nr-t1-shukaku.webp (1 cola)
- nr-t1-matatabi.webp (2 colas)
- nr-t1-isobu.webp (3 colas)
- nr-t1-songoku.webp (4 colas)
- nr-t1-kokuo.webp (5 colas)
- nr-t1-saiken.webp (6 colas)
- nr-t1-chomei.webp (7 colas)
- nr-t1-gyuki.webp (8 colas)
- nr-t1-kurama.webp (9 colas)

### rank/
- nr-t1-genin.webp
- nr-t1-chunin.webp
- nr-t1-jonin.webp
- nr-t1-anbu.webp
- nr-t1-kage.webp

### team/
- nr-t1-team7.webp
- nr-t1-team8.webp
- nr-t1-team10.webp
- nr-t1-teamguy.webp
- nr-t1-akatsuki.webp
- nr-t1-taka.webp
- nr-t1-sound4.webp
- nr-t1-kara.webp

### summon/
- nr-t1-gamabunta.webp
- nr-t1-katsuyu.webp
- nr-t1-manda.webp
- nr-t1-enma.webp
- nr-t1-pakkun.webp

## UI Elements
Ubicación: \`public/images/ui/\`

- konoha-leaf.svg
- ninja-headband.svg
- kunai.svg
- shuriken.svg
- scroll.svg
- chakra-symbol.svg

## TOTAL: ~${imagesNeeded.length + 70} imágenes aproximadamente
`;

fs.writeFileSync(path.join(__dirname, '../IMAGES_NEEDED.md'), imagesReport);
console.log('\n📋 Lista de imágenes guardada en IMAGES_NEEDED.md');
