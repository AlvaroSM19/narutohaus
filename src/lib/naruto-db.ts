// NarutoHaus - Base de datos de Naruto
// Adaptador limpio usando los datos de dattebayo_dump

import charactersJson from '../data/characters.json';
import clansJson from '../data/clans.json';
import villagesJson from '../data/villages.json';
import teamsJson from '../data/teams.json';
import kekkeiGenkaiJson from '../data/kekkei_genkai.json';
import akatsukiJson from '../data/akatsuki.json';
import tailedBeastsJson from '../data/tailed_beasts.json';

// ===== TIPOS =====

export interface NarutoCharacter {
  id: number;
  name: string;
  image: string;
  village: string | null;
  clan: string | null;
  team: string | null;
  kekkeiGenkai: string[];
  rank: string;
  powerLevel: number;
  isJinchuuriki: boolean;
  isAkatsuki: boolean;
  sex: string;
  status: string;
}

interface RawCharacter {
  id: number;
  name: string;
  images?: string[];
  personal?: {
    sex?: string;
    status?: string;
    birthdate?: string;
    clan?: string;
    classification?: string | string[];
    affiliation?: string[];
    kekkeiGenkai?: string[];
  };
  rank?: {
    ninjaRank?: Record<string, string>;
  };
  natureType?: string[];
}

interface RawCollection<T> {
  collection: string;
  count: number;
  items: T[];
}

interface RawRelation {
  id: number;
  name: string;
  characters: number[];
}

// ===== CARGA DE DATOS =====

const rawCharacters = (charactersJson as RawCollection<RawCharacter>).items;
const clans = (clansJson as RawCollection<RawRelation>).items;
const villages = (villagesJson as RawCollection<RawRelation>).items;
const teams = (teamsJson as RawCollection<RawRelation>).items;
const kekkeiGenkaiList = (kekkeiGenkaiJson as RawCollection<RawRelation>).items;
const akatsukiData = (akatsukiJson as RawCollection<{ id: number }>).items;
const tailedBeasts = (tailedBeastsJson as RawCollection<{ id: number; personal?: { 'jinchūriki'?: string[] } }>).items;

// ===== MAPAS DE BÚSQUEDA =====

const clanMap = new Map<number, string>();
clans.forEach(clan => {
  const cleanName = clan.name.replace(/\s*\(.*\)/g, '').trim();
  clan.characters.forEach(charId => clanMap.set(charId, cleanName));
});

const villageMap = new Map<number, string>();
const villageNames: Record<string, string> = {
  'Konohagakure': 'Konoha',
  'Sunagakure': 'Suna', 
  'Kirigakure': 'Kiri',
  'Kumogakure': 'Kumo',
  'Iwagakure': 'Iwa',
  'Amegakure': 'Ame',
  'Otogakure': 'Oto',
  'Takigakure': 'Taki',
};
villages.forEach(village => {
  const shortName = villageNames[village.name] || village.name;
  village.characters.forEach(charId => {
    if (!villageMap.has(charId)) villageMap.set(charId, shortName);
  });
});

const teamMap = new Map<number, string>();
teams.forEach(team => {
  const cleanName = team.name.replace(/\s*\(.*\)/g, '').trim();
  team.characters.forEach(charId => {
    if (!teamMap.has(charId)) teamMap.set(charId, cleanName);
  });
});

const kekkeiMap = new Map<number, string[]>();
kekkeiGenkaiList.forEach(kg => {
  kg.characters.forEach(charId => {
    const existing = kekkeiMap.get(charId) || [];
    kekkeiMap.set(charId, [...existing, kg.name]);
  });
});

const akatsukiSet = new Set(akatsukiData.map(m => m.id));

// Jinchuuriki por nombre
const jinchuurikiNames = new Set<string>();
tailedBeasts.forEach(beast => {
  beast.personal?.['jinchūriki']?.forEach(name => jinchuurikiNames.add(name.toLowerCase()));
});

// ===== NIVELES DE PODER (personajes famosos) =====

const POWER_LEVELS: Record<string, number> = {
  // God tier (95-100)
  'Kaguya Ōtsutsuki': 100, 'Hagoromo Ōtsutsuki': 99, 'Isshiki Ōtsutsuki': 98,
  'Naruto Uzumaki': 97, 'Sasuke Uchiha': 96, 'Madara Uchiha': 95, 'Hashirama Senju': 94,
  
  // Legendary (85-94)
  'Obito Uchiha': 93, 'Minato Namikaze': 92, 'Itachi Uchiha': 91, 'Nagato': 90,
  'Might Guy': 89, 'Tobirama Senju': 88, 'Orochimaru': 87, 'Jiraiya': 86,
  'Tsunade': 85, 'Hiruzen Sarutobi': 84, 'Killer B': 83, 'Pain': 82,
  
  // Elite (70-84)
  'Kakashi Hatake': 81, 'Gaara': 80, 'Kabuto Yakushi': 79, 'Kisame Hoshigaki': 78,
  'Deidara': 77, 'Sasori': 76, 'Konan': 75, 'Kakuzu': 74, 'Hidan': 73,
  'Ōnoki': 71, 'Mei Terumī': 70, 'Danzō Shimura': 69,
  
  // High (55-69)
  'Shisui Uchiha': 68, 'Neji Hyūga': 67, 'Rock Lee': 66, 'Yamato': 65,
  'Asuma Sarutobi': 64, 'Zabuza Momochi': 63, 'Haku': 62, 'Temari': 61,
  'Kankurō': 60, 'Chiyo': 59, 'Darui': 58, 'Chōjūrō': 57, 'Kurotsuchi': 56,
  
  // Mid (40-54)
  'Sakura Haruno': 55, 'Hinata Hyūga': 54, 'Shikamaru Nara': 53, 'Sai': 52,
  'Ino Yamanaka': 51, 'Chōji Akimichi': 50, 'Kiba Inuzuka': 49, 'Shino Aburame': 48,
  'Tenten': 47, 'Kurenai Yūhi': 46, 'Iruka Umino': 45, 'Anko Mitarashi': 44,
  'Konohamaru Sarutobi': 43, 'Suigetsu Hōzuki': 42, 'Karin': 41, 'Jūgo': 40,
  
  // Ōtsutsuki & Boruto era
  'Momoshiki Ōtsutsuki': 92, 'Kinshiki Ōtsutsuki': 85, 'Toneri Ōtsutsuki': 80,
  'Kawaki': 78, 'Boruto Uzumaki': 65, 'Sarada Uchiha': 55, 'Mitsuki': 58,
};

// ===== FUNCIONES DE PROCESAMIENTO =====

function getImageUrl(char: RawCharacter): string {
  // Usar imágenes locales - están en /public/images/characters/{id}.webp
  return `/images/characters/${char.id}.webp`;
}

function getRank(char: RawCharacter): string {
  const rankData = char.rank?.ninjaRank;
  if (!rankData) return 'Unknown';
  
  const ranks = Object.values(rankData);
  if (ranks.some(r => r.includes('Kage'))) return 'Kage';
  if (ranks.some(r => r.includes('Jōnin') || r.includes('Jonin'))) return 'Jōnin';
  if (ranks.some(r => r.includes('Chūnin') || r.includes('Chunin'))) return 'Chūnin';
  if (ranks.some(r => r.includes('Genin'))) return 'Genin';
  return 'Unknown';
}

function getPowerLevel(char: RawCharacter): number {
  // Buscar por nombre exacto
  if (POWER_LEVELS[char.name]) return POWER_LEVELS[char.name];
  
  // Buscar por coincidencia parcial
  for (const [name, power] of Object.entries(POWER_LEVELS)) {
    if (char.name.includes(name) || name.includes(char.name)) return power;
  }
  
  // Calcular dinámicamente
  let power = 30;
  
  const kg = kekkeiMap.get(char.id) || [];
  if (kg.some(k => k.includes('Rinnegan'))) power = Math.max(power, 85);
  if (kg.some(k => k.includes('Mangekyō'))) power = Math.max(power, 75);
  if (kg.some(k => k.includes('Sharingan'))) power = Math.max(power, 55);
  if (kg.some(k => k.includes('Byakugan'))) power = Math.max(power, 50);
  
  if (akatsukiSet.has(char.id)) power = Math.max(power, 70);
  
  const rank = getRank(char);
  if (rank === 'Kage') power = Math.max(power, 70);
  else if (rank === 'Jōnin') power = Math.max(power, 50);
  else if (rank === 'Chūnin') power = Math.max(power, 35);
  
  // Pequeña variación para diferenciar
  return power + (char.id % 10) * 0.1;
}

function isJinchuuriki(char: RawCharacter): boolean {
  if (jinchuurikiNames.has(char.name.toLowerCase())) return true;
  const cls = char.personal?.classification;
  if (!cls) return false;
  const arr = Array.isArray(cls) ? cls : [cls];
  return arr.some(c => c.includes('Jinchūriki'));
}

// ===== PROCESAR PERSONAJES =====

function processCharacters(): NarutoCharacter[] {
  const processed: NarutoCharacter[] = [];
  
  for (const char of rawCharacters) {
    if (!char.images || char.images.length === 0) continue;
    
    processed.push({
      id: char.id,
      name: char.name,
      image: getImageUrl(char),
      village: villageMap.get(char.id) || null,
      clan: clanMap.get(char.id) || null,
      team: teamMap.get(char.id) || null,
      kekkeiGenkai: kekkeiMap.get(char.id) || [],
      rank: getRank(char),
      powerLevel: getPowerLevel(char),
      isJinchuuriki: isJinchuuriki(char),
      isAkatsuki: akatsukiSet.has(char.id),
      sex: char.personal?.sex || 'Unknown',
      status: char.personal?.status || 'Unknown',
    });
  }
  
  return processed.sort((a, b) => b.powerLevel - a.powerLevel);
}

// ===== EXPORTACIONES =====

export const ALL_CHARACTERS = processCharacters();

// Los 100 más famosos (por powerLevel)
export const FAMOUS_CHARACTERS = ALL_CHARACTERS.slice(0, 100);

// Funciones útiles para los juegos
export function getRandomCharacter(): NarutoCharacter {
  return FAMOUS_CHARACTERS[Math.floor(Math.random() * FAMOUS_CHARACTERS.length)];
}

export function getRandomCharacters(count: number, from: NarutoCharacter[] = FAMOUS_CHARACTERS): NarutoCharacter[] {
  const shuffled = [...from].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export function getCharactersByVillage(village: string): NarutoCharacter[] {
  return ALL_CHARACTERS.filter(c => c.village === village);
}

export function getCharactersByClan(clan: string): NarutoCharacter[] {
  return ALL_CHARACTERS.filter(c => c.clan === clan);
}

export function getCharactersByKekkeiGenkai(kg: string): NarutoCharacter[] {
  return ALL_CHARACTERS.filter(c => c.kekkeiGenkai.includes(kg));
}

export function getAkatsukiMembers(): NarutoCharacter[] {
  return ALL_CHARACTERS.filter(c => c.isAkatsuki);
}

export function getJinchuuriki(): NarutoCharacter[] {
  return ALL_CHARACTERS.filter(c => c.isJinchuuriki);
}

// Todas las aldeas, clanes y kekkei genkai únicos
export const ALL_VILLAGES = [...new Set(ALL_CHARACTERS.map(c => c.village).filter(Boolean))] as string[];
export const ALL_CLANS = [...new Set(ALL_CHARACTERS.map(c => c.clan).filter(Boolean))] as string[];
export const ALL_KEKKEI_GENKAI = [...new Set(ALL_CHARACTERS.flatMap(c => c.kekkeiGenkai))];

console.log(`NarutoHaus DB: ${ALL_CHARACTERS.length} personajes cargados`);
