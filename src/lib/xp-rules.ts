// Centralized XP computation rules for all games.
// Returns null when the session should not award XP (to prevent easy farming).
// 
// SISTEMA DE XP v2 - BALANCEADO Y JUSTO
// =====================================
// Principios:
// 1. Victorias siempre dan XP base (recompensa el esfuerzo)
// 2. Bonus por rendimiento (velocidad, precisión, racha)
// 3. Juegos más difíciles = más XP potencial
// 4. Anti-farming: caps diarios + mínimo de performance

export interface GameXpGrant { amount: number; kind: string; meta: any }

function clamp(v:number,min:number,max:number){ return v < min ? min : v > max ? max : v }

// XP por victoria base y máximos por juego (valores justos y balanceados)
const XP_CONFIG = {
  tapone:      { base: 60,  max: 200, minRank: 1 },      // Elimina personajes
  connections: { base: 70,  max: 180, minTime: 3000 },   // Agrupa 4 categorías
  memorygrid:  { base: 50,  max: 160, minScore: 1 },     // Memory cards
  tictactoe:   { base: 40,  max: 100, minTime: 5000 },   // Tres en raya
  wordle:      { base: 50,  max: 140, maxAttempts: 6 },  // Anime Wordle
  higherlower: { base: 40,  max: 150, minStreak: 3 },    // Bounty comparison
  onepiecedle: { base: 60,  max: 150, maxAttempts: 8 },  // Adivina personaje
  crewquiz:    { base: 60,  max: 200, minScore: 5 },     // Quiz de tripulación
  impostor:    { base: 50,  max: 180, minStreak: 2 },    // Encuentra impostor
};

export function computeGameXp(game: string, data: any): GameXpGrant | null {
  switch(game){
    case 'tapone': {
      // XP por victoria: base + bonus por rank alto + bonus por bounty
      const rank = Number(data?.rank);
      const score = Number(data?.score) || 0;
      const bountyValue = Number(data?.bountyValue) || 0;
      if(!Number.isFinite(rank) || rank <= 0) return null;
      
      const r = clamp(rank, 1, 20);
      const cfg = XP_CONFIG.tapone;
      
      // Base + bonus por rank (rank 1 = +100, rank 20 = +5)
      const rankBonus = Math.round((21 - r) * 5);
      // Bonus por bounty acumulada (hasta +40)
      const bountyBonus = Math.min(40, Math.floor(bountyValue / 500_000_000));
      
      const amount = clamp(cfg.base + rankBonus + bountyBonus, cfg.base, cfg.max);
      return { amount, kind:'game:tapone:win', meta:{ rank, score, bountyValue } };
    }
    
    case 'higherlower': {
      // XP por racha: base + bonus progresivo por racha
      const streak = Number(data?.streak);
      if(!Number.isFinite(streak) || streak < XP_CONFIG.higherlower.minStreak) return null;
      
      const s = clamp(streak, 3, 50);
      const cfg = XP_CONFIG.higherlower;
      
      // Bonus logarítmico por racha (evita farming infinito)
      const streakBonus = Math.round(Math.log2(s) * 25);
      
      const amount = clamp(cfg.base + streakBonus, cfg.base, cfg.max);
      return { amount, kind:'game:higherlower:win', meta:{ streak } };
    }
    
    case 'impostor': {
      // XP por victoria: base + racha + velocidad
      const streak = Number(data?.streak);
      const score = Number(data?.score) || 0;
      const timeMs = Number(data?.timeMs) || 0;
      if(!Number.isFinite(streak) || streak < XP_CONFIG.impostor.minStreak) return null;
      
      const cfg = XP_CONFIG.impostor;
      
      // Bonus por racha (hasta +60)
      const streakBonus = Math.min(60, streak * 8);
      // Bonus por puntuación (hasta +40)
      const scoreBonus = Math.min(40, Math.floor(score / 50));
      // Bonus por velocidad (hasta +30)
      const speedBonus = timeMs > 0 ? Math.max(0, Math.round((60000 - timeMs) / 2000)) : 0;
      
      const amount = clamp(cfg.base + streakBonus + scoreBonus + speedBonus, cfg.base, cfg.max);
      return { amount, kind:'game:impostor:win', meta:{ streak, score, timeMs } };
    }
    
    case 'connections': {
      // XP por victoria: base + bonus por velocidad + bonus por vidas restantes
      const won = !!data?.won;
      const timeMs = Number(data?.timeMs);
      const lives = Number(data?.lives) || 0;
      if(!won) return null;
      if(!Number.isFinite(timeMs) || timeMs <= XP_CONFIG.connections.minTime) return null;
      
      const cfg = XP_CONFIG.connections;
      const t = clamp(timeMs, 0, 300000);
      
      // Bonus por velocidad (más rápido = más XP, hasta +70)
      const speedRatio = (300000 - t) / 300000;
      const speedBonus = Math.round(speedRatio * 70);
      // Bonus por vidas restantes (hasta +40)
      const livesBonus = lives * 8;
      
      const amount = clamp(cfg.base + speedBonus + livesBonus, cfg.base, cfg.max);
      return { amount, kind:'game:connections:win', meta:{ timeMs, lives } };
    }
    
    case 'tictactoe': {
      // XP por victoria: base + bonus por velocidad
      const won = !!data?.won;
      const timeMs = Number(data?.timeMs);
      if(!won) return null;
      if(!Number.isFinite(timeMs) || timeMs <= XP_CONFIG.tictactoe.minTime) return null;
      
      const cfg = XP_CONFIG.tictactoe;
      const t = clamp(timeMs, 0, 180000);
      
      // Bonus por velocidad (hasta +60)
      const speedRatio = (180000 - t) / 180000;
      const speedBonus = Math.round(speedRatio * 60);
      
      const amount = clamp(cfg.base + speedBonus, cfg.base, cfg.max);
      return { amount, kind:'game:tictactoe:win', meta:{ timeMs } };
    }
    
    case 'crewquiz': {
      // XP por completar quiz: base + bonus por puntuación + bonus por completar
      const score = Number(data?.score) || 0;
      const completed = !!data?.completed;
      const total = Number(data?.total) || 10;
      if(score < XP_CONFIG.crewquiz.minScore && !completed) return null;
      
      const cfg = XP_CONFIG.crewquiz;
      
      // Bonus por respuestas correctas (hasta +80)
      const scoreBonus = Math.min(80, score * 6);
      // Bonus por completar el quiz (hasta +60)
      const completionBonus = completed ? 60 : 0;
      
      const amount = clamp(cfg.base + scoreBonus + completionBonus, cfg.base, cfg.max);
      return { amount, kind: completed ? 'game:crewquiz:complete' : 'game:crewquiz:partial', meta:{ score, completed, total } };
    }
    
    case 'memorygrid': {
      // XP por terminar: base + eficiencia + velocidad
      const score = Number(data?.score) || 0;
      const timeMs = Number(data?.timeMs);
      const moves = Number(data?.moves) || 0;
      const pairs = Number(data?.pairs) || score;
      if(score < XP_CONFIG.memorygrid.minScore) return null;
      if(!Number.isFinite(timeMs) || timeMs <= 10000) return null;
      
      const cfg = XP_CONFIG.memorygrid;
      const t = clamp(timeMs, 0, 600000);
      
      // Eficiencia: pares encontrados / movimientos (ideal = 1.0)
      const efficiency = pairs / Math.max(1, moves);
      const effBonus = Math.min(60, Math.round(efficiency * 80));
      // Bonus por velocidad (hasta +50)
      const speedRatio = (600000 - t) / 600000;
      const speedBonus = Math.round(speedRatio * 50);
      
      const amount = clamp(cfg.base + effBonus + speedBonus, cfg.base, cfg.max);
      return { amount, kind:'game:memorygrid:win', meta:{ score, timeMs, moves, pairs } };
    }
    
    case 'onepiecedle': {
      // XP por adivinar: base + bonus por menos intentos
      const attempts = Number(data?.attempts);
      const won = !!data?.won;
      if(!won) return null;
      if(!Number.isFinite(attempts) || attempts <= 0) return null;
      
      const cfg = XP_CONFIG.onepiecedle;
      const a = clamp(attempts, 1, cfg.maxAttempts);
      
      // Bonus inverso: menos intentos = más XP (hasta +90)
      const attemptsBonus = Math.round((cfg.maxAttempts - a + 1) * 12);
      
      const amount = clamp(cfg.base + attemptsBonus, cfg.base, cfg.max);
      return { amount, kind:'game:onepiecedle:win', meta:{ attempts } };
    }
    
    case 'wordle': {
      // XP por adivinar: base + bonus por intentos + bonus por longitud
      const won = !!data?.won;
      const attempt = Number(data?.attempt);
      const wordLength = Number(data?.wordLength) || 5;
      if(!won) return null;
      if(!Number.isFinite(attempt) || attempt <= 0) return null;
      
      const cfg = XP_CONFIG.wordle;
      const a = clamp(attempt, 1, cfg.maxAttempts);
      
      // Bonus por menos intentos (hasta +60)
      const attemptsBonus = Math.round((cfg.maxAttempts - a + 1) * 10);
      // Bonus por palabras largas (hasta +30)
      const lengthBonus = Math.min(30, Math.max(0, (wordLength - 4) * 5));
      
      const amount = clamp(cfg.base + attemptsBonus + lengthBonus, cfg.base, cfg.max);
      return { amount, kind:'game:wordle:win', meta:{ attempt, wordLength } };
    }
    
    default:
      return null;
  }
}

// Exportar configuración para mostrar en UI
export function getXpConfig() {
  return XP_CONFIG;
}
