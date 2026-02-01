// NarutoHaus - Naruto Characters Database Adapter
// Adapts Naruto data to the AnimeCharacter interface for game compatibility

import { 
  NARUTO_CHARACTERS, 
  NarutoCharacter,
  VILLAGES,
  CLANS,
  RANKS,
  CHAKRA_NATURES,
  getCharacterById as getNarutoCharacterById,
  getCharacterByName as getNarutoCharacterByName,
  getCharactersByVillage,
  getCharactersByClan,
  getAkatsukiMembers,
  getJinchuuriki,
  getRandomCharacters
} from './naruto-data';

// Re-export NarutoCharacter type for direct usage
export type { NarutoCharacter } from './naruto-data';

// Re-export useful constants
export { VILLAGES, CLANS, RANKS, CHAKRA_NATURES };

// Interface compatible with existing game components
export interface AnimeCharacter {
  // Naruto-specific fields
  id: string;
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
  
  // Compatibility aliases for existing games
  crew: string | null;           // Alias of village
  origin: string | null;         // Alias of village  
  haki: boolean | null;          // Maps to hasKekkeiGenkai
  hakiTypes: string[];           // Maps to kekkeiGenkai
  devilFruit: string | null;     // Maps to classification
  bounty: number | null;         // Maps to scaled powerLevel
}

// Convert NarutoCharacter to AnimeCharacter with compatibility fields
function adaptCharacter(char: NarutoCharacter): AnimeCharacter {
  // Determine classification string
  let classification: string | null = null;
  if (char.isJinchuuriki) classification = 'Jinchūriki';
  else if (char.isSage) classification = 'Sage';
  else if (char.isAkatsuki) classification = 'Akatsuki';
  else if (char.isKara) classification = 'Kara';
  else if (char.kekkeiGenkai.length > 0) classification = char.kekkeiGenkai[0];
  
  // Scale powerLevel (1-100) to bounty-like value for Higher/Lower game
  // Top characters get millions, weak characters get thousands
  const scaledBounty = Math.floor(char.powerLevel * char.powerLevel * 1000);
  
  return {
    // Naruto fields
    id: String(char.id),
    name: char.name,
    imageUrl: char.imageUrl,
    village: char.village,
    clan: char.clan,
    team: char.team,
    kekkeiGenkai: char.kekkeiGenkai,
    chakraNatures: char.chakraNatures,
    rank: char.rank,
    powerLevel: char.powerLevel,
    isJinchuuriki: char.isJinchuuriki,
    isSage: char.isSage,
    isAkatsuki: char.isAkatsuki,
    isKara: char.isKara,
    sex: char.sex,
    features: char.features,
    
    // Compatibility aliases
    crew: char.village,
    origin: char.village,
    haki: char.kekkeiGenkai.length > 0,
    hakiTypes: char.kekkeiGenkai,
    devilFruit: classification,
    bounty: scaledBounty
  };
}

// Adapted characters array
const ANIME_CHARACTERS: AnimeCharacter[] = NARUTO_CHARACTERS.map(adaptCharacter);

// ========== FAMOUS CHARACTERS ==========
// Top 200 most iconic Naruto characters for games
// Top 30 for TapOne rotating images
const FAMOUS_NAMES_200 = [
  // Main protagonists & antagonists (30 most famous - used for TapOne)
  'Naruto Uzumaki', 'Sasuke Uchiha', 'Sakura Haruno', 'Kakashi Hatake',
  'Itachi Uchiha', 'Madara Uchiha', 'Obito Uchiha', 'Pain', 'Nagato',
  'Minato Namikaze', 'Jiraiya', 'Tsunade', 'Orochimaru', 'Gaara',
  'Rock Lee', 'Neji Hyūga', 'Hinata Hyūga', 'Shikamaru Nara', 
  'Might Guy', 'Killer B', 'Hashirama Senju', 'Tobirama Senju',
  'Hiruzen Sarutobi', 'Deidara', 'Sasori', 'Kisame Hoshigaki',
  'Konan', 'Kabuto Yakushi', 'Kaguya Ōtsutsuki', 'Hagoromo Ōtsutsuki',
  
  // Core supporting cast (31-60)
  'Ino Yamanaka', 'Chōji Akimichi', 'Shino Aburame', 'Kiba Inuzuka',
  'Tenten', 'Temari', 'Kankurō', 'Asuma Sarutobi', 'Kurenai Yūhi',
  'Yamato', 'Sai', 'Anko Mitarashi', 'Iruka Umino', 'Konohamaru Sarutobi',
  'Hidan', 'Kakuzu', 'Zetsu', 'Tobi', 'Shisui Uchiha', 'Izuna Uchiha',
  'Kushina Uzumaki', 'Mito Uzumaki', 'Zabuza Momochi', 'Haku',
  'Suigetsu Hōzuki', 'Karin', 'Jūgo', 'Danzo Shimura', 'Shizune', 'Yahiko',
  
  // Kages & Village Leaders (61-90)
  'A', 'Ōnoki', 'Mei Terumī', 'Darui', 'Chōjūrō', 'Kurotsuchi',
  'Rasa', 'Ay', 'Gengetsu Hōzuki', 'Mū', 'Yagura Karatachi',
  'Hiashi Hyūga', 'Fugaku Uchiha', 'Chiyo', 'Ebizō', 'Pakura',
  'Gari', 'Toroi', 'Dodai', 'Samui', 'Karui', 'Omoi', 'C', 'Atsui',
  'Homura Mitokado', 'Koharu Utatane', 'Baki', 'Ao', 'Chōza Akimichi',
  
  // Ōtsutsuki Clan (91-105)
  'Hamura Ōtsutsuki', 'Indra Ōtsutsuki', 'Ashura Ōtsutsuki', 
  'Toneri Ōtsutsuki', 'Momoshiki Ōtsutsuki', 'Kinshiki Ōtsutsuki',
  'Isshiki Ōtsutsuki', 'Urashiki Ōtsutsuki', 'Jigen', 'Kawaki',
  'Boruto Uzumaki', 'Sarada Uchiha', 'Mitsuki', 'Himawari Uzumaki', 'Code',
  
  // Jinchuuriki (106-115)
  'Utakata', 'Rōshi', 'Han', 'Fū', 'Yugito Nii', 'Blue B',
  'Bunpuku', 'Shukaku', 'Matatabi', 'Kurama',
  
  // Akatsuki & associates (116-130)
  'Juzo Biwa', 'Kakuzu', 'Shin Uchiha', 'White Zetsu', 'Black Zetsu',
  'Hanzō', 'Mifune', 'Kimimaro', 'Tayuya', 'Sakon', 'Ukon',
  'Kidōmaru', 'Jirōbō', 'Guren', 'Yukimaru',
  
  // Extended Konoha (131-160)
  'Moegi Kazamatsuri', 'Udon Ise', 'Hanabi Hyūga', 'Ebisu',
  'Genma Shiranui', 'Raidō Namiashi', 'Aoba Yamashiro', 'Ibiki Morino',
  'Izumo Kamizuki', 'Kotetsu Hagane', 'Hayate Gekkō', 'Yūgao Uzuki',
  'Shibi Aburame', 'Tsume Inuzuka', 'Inoichi Yamanaka', 'Shikaku Nara',
  'Nawaki', 'Dan Katō', 'Koharu', 'Homura', 'Teuchi', 'Ayame',
  'Tazuna', 'Inari', 'Tsunami', 'Gamabunta', 'Gamakichi', 'Fukasaku',
  'Shima', 'Enma',
  
  // Extended Sand, Mist, Cloud, Stone (161-190)
  'Maki', 'Pakura', 'Toroi', 'Jinpachi Munashi', 'Kushimaru Kuriarare',
  'Fuguki Suikazan', 'Jinin Akebino', 'Ameyuri Ringo', 'Mangetsu Hōzuki',
  'Raiga Kurosuki', 'Ranmaru', 'Suigetsu Hōzuki', 'Kinkaku', 'Ginkaku',
  'Dui', 'Shee', 'Atsui', 'Torune Aburame', 'Fū Yamanaka',
  'Akatsuchi', 'Kitsuchi', 'Deidara', 'Han', 'Rōshi', 'Gari',
  'Kurotsuchi', 'Suzumebachi', 'Jibachi', 'Kurobachi', 'Nurari',
  
  // Kara members (191-200)
  'Delta', 'Boro', 'Victor', 'Deepa', 'Kashin Koji', 'Amado',
  'Ada', 'Daemon', 'Bug', 'Eida'
];

// Get famous characters only (for Wordle - top 200)
export const getFamousCharacters = (): AnimeCharacter[] => {
  const famousSet = new Set(FAMOUS_NAMES_200.map(n => n.toLowerCase()));
  return ANIME_CHARACTERS.filter(char => 
    famousSet.has(char.name.toLowerCase()) ||
    FAMOUS_NAMES_200.some(fn => char.name.toLowerCase().includes(fn.toLowerCase()))
  ).sort((a, b) => b.powerLevel - a.powerLevel);
};

// Get famous characters with unique bounties for Higher/Lower game
export const getFamousCharactersForHigherLower = (): AnimeCharacter[] => {
  const famous = getFamousCharacters();
  // Ensure unique bounties by adding small variation
  const seen = new Set<number>();
  return famous.map((char, idx) => {
    let bounty = char.bounty || 0;
    // Add small variation to ensure uniqueness
    while (seen.has(bounty)) {
      bounty += Math.floor(Math.random() * 100) + 1;
    }
    seen.add(bounty);
    return { ...char, bounty };
  }).sort((a, b) => (b.bounty || 0) - (a.bounty || 0));
};

// Get top 30 most famous for TapOne spinning images
export const getTop30Famous = (): AnimeCharacter[] => {
  const top30Names = new Set(FAMOUS_NAMES_200.slice(0, 30).map(n => n.toLowerCase()));
  return ANIME_CHARACTERS.filter(char =>
    top30Names.has(char.name.toLowerCase()) ||
    FAMOUS_NAMES_200.slice(0, 30).some(fn => char.name.toLowerCase().includes(fn.toLowerCase()))
  ).sort((a, b) => b.powerLevel - a.powerLevel);
};

// Helper functions for character data
export const getAllCharacters = (): AnimeCharacter[] => {
  return ANIME_CHARACTERS;
};

export const getCharacterByName = (name: string): AnimeCharacter | undefined => {
  return ANIME_CHARACTERS.find(char =>
    char.name.toLowerCase().includes(name.toLowerCase())
  );
};

export const getCharacterById = (id: string): AnimeCharacter | undefined => {
  return ANIME_CHARACTERS.find(char => char.id === id);
};

export const getCharactersByCrew = (crew: string): AnimeCharacter[] => {
  return ANIME_CHARACTERS.filter(char => 
    char.crew && char.crew.toLowerCase().includes(crew.toLowerCase())
  );
};

// For Naruto: get by village (alias of crew)
export const getCharactersByVillageAdapted = (village: string): AnimeCharacter[] => {
  return ANIME_CHARACTERS.filter(char => 
    char.village && char.village.toLowerCase().includes(village.toLowerCase())
  );
};

// For Naruto: get by clan
export const getCharactersByClanAdapted = (clan: string): AnimeCharacter[] => {
  return ANIME_CHARACTERS.filter(char => 
    char.clan && char.clan.toLowerCase().includes(clan.toLowerCase())
  );
};

export const getAllCrews = (): string[] => {
  const crews = new Set(ANIME_CHARACTERS.map(char => char.crew).filter(Boolean));
  return Array.from(crews as Set<string>).sort();
};

export const getAllVillages = (): string[] => {
  return VILLAGES;
};

export const getAllClans = (): string[] => {
  return CLANS;
};

export const getAllOrigins = (): string[] => {
  // For compatibility - returns villages
  return VILLAGES;
};

export const getRandomCharacter = (): AnimeCharacter => {
  const randomIndex = Math.floor(Math.random() * ANIME_CHARACTERS.length);
  return ANIME_CHARACTERS[randomIndex];
};

export const getCharactersByHaki = (hasHaki: boolean): AnimeCharacter[] => {
  // For Naruto: haki = has kekkei genkai
  return ANIME_CHARACTERS.filter(char => char.haki === hasHaki);
};

export const getCharactersByKekkeiGenkai = (hasKG: boolean): AnimeCharacter[] => {
  return ANIME_CHARACTERS.filter(char => 
    hasKG ? char.kekkeiGenkai.length > 0 : char.kekkeiGenkai.length === 0
  );
};

export const getCharactersByBountyRange = (min: number, max: number): AnimeCharacter[] => {
  return ANIME_CHARACTERS.filter(char => 
    char.bounty !== null && char.bounty >= min && char.bounty <= max
  );
};

export const getCharactersByPowerRange = (min: number, max: number): AnimeCharacter[] => {
  return ANIME_CHARACTERS.filter(char => 
    char.powerLevel >= min && char.powerLevel <= max
  );
};

export const getCharactersByRank = (rank: string): AnimeCharacter[] => {
  return ANIME_CHARACTERS.filter(char => char.rank === rank);
};

export const getAkatsukiMembersAdapted = (): AnimeCharacter[] => {
  return ANIME_CHARACTERS.filter(char => char.isAkatsuki);
};

export const getJinchuurikiAdapted = (): AnimeCharacter[] => {
  return ANIME_CHARACTERS.filter(char => char.isJinchuuriki);
};

export const getKaraMembersAdapted = (): AnimeCharacter[] => {
  return ANIME_CHARACTERS.filter(char => char.isKara);
};

export const getSagesAdapted = (): AnimeCharacter[] => {
  return ANIME_CHARACTERS.filter(char => char.isSage);
};

// Characters with missing image files - exclude from visual games
export const CHARACTERS_WITHOUT_IMAGES = new Set<string>();

// Get characters with valid images only (for visual games)
export const getCharactersWithImages = (): AnimeCharacter[] => {
  return ANIME_CHARACTERS.filter(char => !CHARACTERS_WITHOUT_IMAGES.has(char.id));
};

// Format power level as a "bounty" style display
export const formatBounty = (bounty: number | null): string => {
  if (bounty === null || bounty === 0) return 'Unknown Power';
  if (bounty >= 1000000) return `${(bounty / 1000000).toFixed(1)}M Power`;
  if (bounty >= 1000) return `${(bounty / 1000).toFixed(0)}K Power`;
  return `${bounty} Power`;
};

// Format power level in ninja style
export const formatPowerLevel = (power: number): string => {
  if (power >= 95) return `${power} - Legendary`;
  if (power >= 85) return `${power} - Kage Level`;
  if (power >= 75) return `${power} - Elite Jōnin`;
  if (power >= 60) return `${power} - Jōnin`;
  if (power >= 45) return `${power} - Chūnin`;
  if (power >= 30) return `${power} - Genin`;
  return `${power} - Academy`;
};

// Get all unique kekkei genkai
export const getAllKekkeiGenkai = (): string[] => {
  const kgSet = new Set<string>();
  ANIME_CHARACTERS.forEach(char => {
    char.kekkeiGenkai.forEach(kg => kgSet.add(kg));
  });
  return Array.from(kgSet).sort();
};

// Get all unique chakra natures
export const getAllChakraNatures = (): string[] => {
  return CHAKRA_NATURES;
};

// Get characters by chakra nature
export const getCharactersByChakraNature = (nature: string): AnimeCharacter[] => {
  return ANIME_CHARACTERS.filter(char => 
    char.chakraNatures.includes(nature)
  );
};

// Export the array for direct access
export { ANIME_CHARACTERS };

console.log(`NarutoHaus Adapter: ${ANIME_CHARACTERS.length} characters loaded`);
