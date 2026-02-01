// NarutoHaus - Naruto Characters Database
// Uses data from dattebayo_dump with 1431 characters

import charactersJson from '../data/characters.json';
import clansJson from '../data/clans.json';
import villagesJson from '../data/villages.json';
import teamsJson from '../data/teams.json';
import kekkeiGenkaiJson from '../data/kekkei_genkai.json';
import akatsukiJson from '../data/akatsuki.json';
import tailedBeastsJson from '../data/tailed_beasts.json';
import karaJson from '../data/kara.json';

// Types for raw data
interface RawCharacter {
  id: number;
  name: string;
  images?: string[];
  personal?: {
    sex?: string;
    birthdate?: string;
    bloodType?: string;
    clan?: string;
    classification?: string | string[];
    occupation?: string | string[];
    affiliation?: string[];
    team?: string[];
    kekkeiGenkai?: string[];
  };
  rank?: {
    ninjaRank?: Record<string, string>;
  };
  natureType?: string[];
  jutsu?: string[];
  family?: Record<string, string>;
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

interface RawTailedBeast {
  id: number;
  name: string;
  personal?: {
    jinchūriki?: string[];
  };
}

// Exported character interface for games
export interface NarutoCharacter {
  id: number;
  name: string;
  imageUrl: string;
  village: string | null;
  clan: string | null;
  team: string | null;
  kekkeiGenkai: string[];
  chakraNatures: string[];
  rank: string;
  powerLevel: number;
  isJinchuuriki: boolean;
  isSage: boolean;
  isAkatsuki: boolean;
  isKara: boolean;
  sex: string;
  features: string[];
}

// Build lookup maps
const rawCharacters = (charactersJson as RawCollection<RawCharacter>).items;
const clans = (clansJson as RawCollection<RawRelation>).items;
const villages = (villagesJson as RawCollection<RawRelation>).items;
const teams = (teamsJson as RawCollection<RawRelation>).items;
const kekkeiGenkaiList = (kekkeiGenkaiJson as RawCollection<RawRelation>).items;
const akatsukiMembers = (akatsukiJson as RawCollection<{ id: number }>).items;
const tailedBeasts = (tailedBeastsJson as RawCollection<RawTailedBeast>).items;
const karaMembers = (karaJson as RawCollection<{ id: number }>).items;

// Create lookup maps
const clanMap = new Map<number, string>();
clans.forEach(clan => {
  clan.characters.forEach(charId => clanMap.set(charId, clan.name));
});

const villageMap = new Map<number, string>();
villages.forEach(village => {
  village.characters.forEach(charId => {
    if (!villageMap.has(charId)) villageMap.set(charId, village.name);
  });
});

const teamMap = new Map<number, string[]>();
teams.forEach(team => {
  const cleanName = team.name.replace(/\s*\(Anime only\)/gi, '').trim();
  team.characters.forEach(charId => {
    const existing = teamMap.get(charId) || [];
    if (!existing.includes(cleanName)) {
      teamMap.set(charId, [...existing, cleanName]);
    }
  });
});

const kekkeiMap = new Map<number, string[]>();
kekkeiGenkaiList.forEach(kg => {
  kg.characters.forEach(charId => {
    const existing = kekkeiMap.get(charId) || [];
    kekkeiMap.set(charId, [...existing, kg.name]);
  });
});

const akatsukiSet = new Set(akatsukiMembers.map(m => m.id));
const karaSet = new Set(karaMembers.map(m => m.id));

// Jinchuuriki are stored by name in tailed_beasts.json
const jinchuurikiNames = new Set<string>();
tailedBeasts.forEach(beast => {
  beast.personal?.['jinchūriki']?.forEach(name => jinchuurikiNames.add(name));
});

// Check if character is a jinchuuriki
function isJinchuuriki(char: RawCharacter): boolean {
  // Check by name match
  if (jinchuurikiNames.has(char.name)) return true;
  // Also check partial name matches for common jinchuuriki
  const jNameArray = Array.from(jinchuurikiNames);
  for (const jName of jNameArray) {
    if (char.name.includes(jName) || jName.includes(char.name)) return true;
  }
  // Check classification
  const classification = char.personal?.classification;
  if (Array.isArray(classification)) {
    return classification.some(c => c.includes('Jinchūriki'));
  }
  if (typeof classification === 'string') {
    return classification.includes('Jinchūriki');
  }
  return false;
}

// Normalize village name
function normalizeVillage(village: string | null | undefined): string | null {
  if (!village) return null;
  const mapping: Record<string, string> = {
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
  };
  for (const [full, short] of Object.entries(mapping)) {
    if (village.includes(full)) return short;
  }
  return village;
}

// Extract ninja rank
function extractRank(char: RawCharacter): string {
  const rankData = char.rank?.ninjaRank;
  if (!rankData) return 'Unknown';
  
  const allRanks = Object.values(rankData).filter(Boolean);
  if (allRanks.some(r => r.includes('Kage'))) return 'Kage';
  if (allRanks.some(r => r.includes('Jōnin') || r.includes('Jonin'))) return 'Jōnin';
  if (allRanks.some(r => r.includes('Chūnin') || r.includes('Chunin'))) return 'Chūnin';
  if (allRanks.some(r => r.includes('Genin'))) return 'Genin';
  return 'Unknown';
}

// Extract chakra natures
function extractChakraNatures(natureType?: string[]): string[] {
  if (!natureType) return [];
  const mapping: Record<string, string> = {
    'Fire': 'Fire', 'Wind': 'Wind', 'Lightning': 'Lightning',
    'Earth': 'Earth', 'Water': 'Water', 'Yin': 'Yin',
    'Yang': 'Yang', 'Yin–Yang': 'Yin-Yang'
  };
  const natures: string[] = [];
  natureType.forEach(n => {
    const clean = n.replace(/\s*\(.*\)/g, '').replace(' Release', '');
    if (mapping[clean]) natures.push(mapping[clean]);
  });
  return Array.from(new Set(natures));
}

// Power level estimation (1-100) - Unique values for famous characters
// This map ensures each famous character has a unique power level for Higher/Lower game
const POWER_LEVELS: Record<string, number> = {
  // God tier (95-100)
  'Kaguya Ōtsutsuki': 100, 'Hagoromo Ōtsutsuki': 99, 'Isshiki Ōtsutsuki': 98,
  'Naruto Uzumaki': 97, 'Sasuke Uchiha': 96, 'Madara Uchiha': 95, 'Hashirama Senju': 94,
  
  // Legendary tier (85-94)
  'Obito Uchiha': 93, 'Minato Namikaze': 92, 'Itachi Uchiha': 91, 'Nagato': 90,
  'Might Guy': 89, 'Tobirama Senju': 88, 'Orochimaru': 87, 'Jiraiya': 86,
  'Tsunade': 85, 'Hiruzen Sarutobi': 84, 'Killer B': 83, 'Pain': 82,
  
  // Elite tier (70-84)
  'Kakashi Hatake': 81, 'Gaara': 80, 'Kabuto Yakushi': 79, 'Kisame Hoshigaki': 78,
  'Deidara': 77, 'Sasori': 76, 'Konan': 75, 'Kakuzu': 74, 'Hidan': 73,
  'A': 72, 'Ōnoki': 71, 'Mei Terumī': 70, 'Danzo Shimura': 69,
  
  // High tier (55-69)
  'Shisui Uchiha': 68, 'Neji Hyūga': 67, 'Rock Lee': 66, 'Yamato': 65,
  'Asuma Sarutobi': 64, 'Zabuza Momochi': 63, 'Haku': 62, 'Temari': 61,
  'Kankurō': 60, 'Chiyo': 59, 'Darui': 58, 'Chōjūrō': 57, 'Kurotsuchi': 56,
  
  // Mid tier (40-54)
  'Sakura Haruno': 55, 'Hinata Hyūga': 54, 'Shikamaru Nara': 53, 'Sai': 52,
  'Ino Yamanaka': 51, 'Chōji Akimichi': 50, 'Kiba Inuzuka': 49, 'Shino Aburame': 48,
  'Tenten': 47, 'Kurenai Yūhi': 46, 'Iruka Umino': 45, 'Anko Mitarashi': 44,
  'Konohamaru Sarutobi': 43, 'Suigetsu Hōzuki': 42, 'Karin': 41, 'Jūgo': 40,
  
  // Ōtsutsuki clan
  'Momoshiki Ōtsutsuki': 92, 'Kinshiki Ōtsutsuki': 85, 'Toneri Ōtsutsuki': 80,
  'Hamura Ōtsutsuki': 94, 'Indra Ōtsutsuki': 86, 'Ashura Ōtsutsuki': 85,
  
  // Jinchuuriki & Boruto era
  'Yagura Karatachi': 72, 'Utakata': 70, 'Rōshi': 68, 'Han': 67,
  'Fū': 65, 'Yugito Nii': 71, 'Kawaki': 78, 'Boruto Uzumaki': 65,
  'Sarada Uchiha': 55, 'Mitsuki': 58, 'Jigen': 93,
  
  // Kage & leaders
  'Rasa': 65, 'Gengetsu Hōzuki': 70, 'Mū': 72, 'Ay': 73,
  
  // Other notable
  'Kushina Uzumaki': 68, 'Shizune': 42, 'Yahiko': 55, 'Guren': 52,
  'Fugaku Uchiha': 60, 'Hiashi Hyūga': 58, 'Hanabi Hyūga': 45,
  'Himawari Uzumaki': 35, 'Izuna Uchiha': 75, 'Mito Uzumaki': 70,
  'Nawaki': 25, 'Dan Katō': 50, 'Pakura': 55, 'Gari': 52, 'Toroi': 50,
  'Dodai': 48, 'Samui': 45, 'Karui': 44, 'Omoi': 43, 'C': 46, 'Atsui': 42,
  'Zetsu': 60, 'Tobi': 93, // Tobi = Obito
};

function estimatePowerLevel(char: RawCharacter): number {
  const name = char.name;
  
  // Check exact match first
  if (POWER_LEVELS[name]) return POWER_LEVELS[name];
  
  // Check partial matches for variations
  for (const [key, value] of Object.entries(POWER_LEVELS)) {
    if (name.includes(key) || key.includes(name)) return value;
  }
  
  // Dynamic calculation for non-listed characters
  let power = 25;
  
  // Kekkei Genkai bonuses
  const kg = kekkeiMap.get(char.id) || [];
  if (kg.includes('Rinnegan')) power = Math.max(power, 85);
  if (kg.some(k => k.includes('Mangekyō'))) power = Math.max(power, 75);
  if (kg.includes('Sharingan')) power = Math.max(power, 55);
  if (kg.includes('Byakugan')) power = Math.max(power, 50);
  if (kg.length > 0) power = Math.max(power, 45);
  
  // Organization bonuses
  if (akatsukiSet.has(char.id)) power = Math.max(power, 70);
  if (karaSet.has(char.id)) power = Math.max(power, 72);
  
  // Jinchuuriki bonus
  if (isJinchuuriki(char)) power = Math.max(power, 75);
  
  // Rank-based adjustments
  const rank = extractRank(char);
  if (rank === 'Kage') power = Math.max(power, 70);
  else if (rank === 'Jōnin') power = Math.max(power, 50);
  else if (rank === 'Chūnin') power = Math.max(power, 35);
  else if (rank === 'Genin') power = Math.max(power, 20);
  
  // Sage classification
  if (isSage(char)) power = Math.max(power, 65);
  
  // Add small variation based on char id to differentiate similar power levels
  const variation = (char.id % 10) * 0.1;
  
  return Math.min(100, power + variation);
}

// Get main team
function getMainTeam(charId: number): string | null {
  const charTeams = teamMap.get(charId) || [];
  const priority = ['Team 7', 'Team Kakashi', 'Team 8', 'Team 10', 'Team Guy', 
                    'Akatsuki', 'Taka', 'Sound Four', 'Kara', 'Root'];
  
  for (const pt of priority) {
    const found = charTeams.find(t => t.includes(pt));
    if (found) return found;
  }
  
  const filtered = charTeams.filter(t => 
    !t.includes('Allied') && !t.includes('Division') && !t.includes('Forces')
  );
  
  return filtered[0] || charTeams[0] || null;
}

// Check for sage classification
function isSage(char: RawCharacter): boolean {
  const cls = char.personal?.classification;
  if (!cls) return false;
  const arr = Array.isArray(cls) ? cls : [cls];
  return arr.some(c => c.includes('Sage'));
}

// Process all characters
function processCharacters(): NarutoCharacter[] {
  const processed: NarutoCharacter[] = [];
  
  for (const char of rawCharacters) {
    // Skip characters without images
    if (!char.images || char.images.length === 0) continue;
    
    const village = villageMap.get(char.id) || char.personal?.affiliation?.[0] || null;
    const clan = clanMap.get(char.id) || char.personal?.clan || null;
    const kg = kekkeiMap.get(char.id) || char.personal?.kekkeiGenkai || [];
    
    const features: string[] = [];
    if (char.personal?.sex === 'Female') features.push('female');
    if (kg.some(k => k.includes('Sharingan'))) features.push('sharingan');
    if (kg.some(k => k.includes('Byakugan'))) features.push('byakugan');
    if (kg.some(k => k.includes('Rinnegan'))) features.push('rinnegan');
    if (isJinchuuriki(char)) features.push('jinchuuriki');
    if (isSage(char)) features.push('sage');
    if (akatsukiSet.has(char.id)) features.push('akatsuki');
    if (karaSet.has(char.id)) features.push('kara');
    if (clan === 'Uchiha') features.push('uchiha');
    if (clan === 'Hyūga') features.push('hyuga');
    if (clan === 'Uzumaki') features.push('uzumaki');
    if (clan === 'Senju') features.push('senju');
    if (clan === 'Ōtsutsuki') features.push('otsutsuki');
    
    // Use local images - they are stored in /public/images/characters/{id}.webp
    const imageUrl = `/images/characters/${char.id}.webp`;
    
    processed.push({
      id: char.id,
      name: char.name,
      imageUrl,
      village: normalizeVillage(village),
      clan,
      team: getMainTeam(char.id),
      kekkeiGenkai: Array.from(new Set(kg)).slice(0, 3),
      chakraNatures: extractChakraNatures(char.natureType),
      rank: extractRank(char),
      powerLevel: estimatePowerLevel(char),
      isJinchuuriki: isJinchuuriki(char),
      isSage: isSage(char),
      isAkatsuki: akatsukiSet.has(char.id),
      isKara: karaSet.has(char.id),
      sex: char.personal?.sex || 'Unknown',
      features
    });
  }
  
  // Sort by power level
  processed.sort((a, b) => b.powerLevel - a.powerLevel);
  
  return processed;
}

// Export processed characters
export const NARUTO_CHARACTERS: NarutoCharacter[] = processCharacters();

// Helper functions for games
export function getCharacterById(id: number): NarutoCharacter | undefined {
  return NARUTO_CHARACTERS.find(c => c.id === id);
}

export function getCharacterByName(name: string): NarutoCharacter | undefined {
  return NARUTO_CHARACTERS.find(c => c.name.toLowerCase() === name.toLowerCase());
}

export function getCharactersByVillage(village: string): NarutoCharacter[] {
  return NARUTO_CHARACTERS.filter(c => c.village === village);
}

export function getCharactersByClan(clan: string): NarutoCharacter[] {
  return NARUTO_CHARACTERS.filter(c => c.clan === clan);
}

export function getCharactersByTeam(team: string): NarutoCharacter[] {
  return NARUTO_CHARACTERS.filter(c => c.team?.includes(team));
}

export function getAkatsukiMembers(): NarutoCharacter[] {
  return NARUTO_CHARACTERS.filter(c => c.isAkatsuki);
}

export function getJinchuuriki(): NarutoCharacter[] {
  return NARUTO_CHARACTERS.filter(c => c.isJinchuuriki);
}

export function getRandomCharacters(count: number): NarutoCharacter[] {
  const shuffled = [...NARUTO_CHARACTERS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

// Get unique values for filters
export const VILLAGES = Array.from(new Set(NARUTO_CHARACTERS.map(c => c.village).filter(Boolean))) as string[];
export const CLANS = Array.from(new Set(NARUTO_CHARACTERS.map(c => c.clan).filter(Boolean))) as string[];
export const RANKS = Array.from(new Set(NARUTO_CHARACTERS.map(c => c.rank).filter(r => r !== 'Unknown')));
export const CHAKRA_NATURES = ['Fire', 'Wind', 'Lightning', 'Earth', 'Water', 'Yin', 'Yang', 'Yin-Yang'];

console.log(`NarutoHaus: Loaded ${NARUTO_CHARACTERS.length} characters`);
