import fs from 'fs';
import path from 'path';
import { getSession } from './auth-store';
import { prisma } from './prisma';
import { CARD_DEFS } from './awards';
import { evaluateAndAwardAll } from './card-rules';

if (process.env.NODE_ENV === 'production') {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL requerido en producción para progress-store');
}
if (process.env.FORCE_DB && !process.env.DATABASE_URL) {
  throw new Error('FORCE_DB activo pero falta DATABASE_URL (progress-store)');
}

// Very simple per-user progress persistence (file + in-memory fallback) DEV ONLY
// Replace with DB in production.

const dataDir = process.env.DATA_DIR || path.join(process.cwd(), '.data');
const progressFile = path.join(dataDir, 'progress.json');
const useDb = !!process.env.DATABASE_URL;
// Keep this list in sync with Logbook's "TOTAL (9 GAMES)" tiles
const KNOWN_GAME_IDS = ['tapone','higherlower','connections','tictactoe','impostor','crewquiz','grid','onepiecedle','wordle'] as const;

interface ProgressRecord { userId: string; progress: any; updatedAt: string }
interface LeaderboardEntry { userId: string; username: string; avatarId: string | null; totalGames: number; gamesPlayedById: Record<string, number> }
export interface StreakEntry { userId: string; username: string; avatarId: string | null; streak: number }
export interface TimeHighScoreEntry { userId: string; username: string; avatarId: string | null; timeMs: number; updatedAt?: string }
export interface ImpostorHighScoreEntry { userId: string; username: string; avatarId: string | null; bestStreak: number; bestScore: number; updatedAt?: string }
export interface HigherLowerHighScoreEntry { userId: string; username: string; avatarId: string | null; bestStreak: number; updatedAt?: string }
export interface XpEntry { userId: string; username: string; avatarId: string | null; level: number; xpTotal: number }
// New high score entry types for remaining games
export interface TapOneHighScoreEntry { userId: string; username: string; avatarId: string | null; bestRank: number; bestScore: number; bountyValue: number; updatedAt?: string }
export interface CrewQuizHighScoreEntry { userId: string; username: string; avatarId: string | null; bestScore: number; completedRuns: number; updatedAt?: string }
export interface WordleHighScoreEntry { userId: string; username: string; avatarId: string | null; bestAttempts: number; longestWordLength: number; updatedAt?: string }
export interface OnePiecedleHighScoreEntry { userId: string; username: string; avatarId: string | null; bestWinAttempts: number; updatedAt?: string }
export interface MemoryGridHighScoreEntry { userId: string; username: string; avatarId: string | null; bestScore: number; bestTime: number; leastMoves: number; updatedAt?: string }
interface Memory { items: ProgressRecord[] }
const g: any = globalThis as any;
if (!g.__PROGRESS_MEM__) g.__PROGRESS_MEM__ = { items: [] } as Memory;
const mem: Memory = g.__PROGRESS_MEM__;

function ensure() {
  try {
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
    if (!fs.existsSync(progressFile)) fs.writeFileSync(progressFile, '[]');
  } catch {}
}
function readAll(): ProgressRecord[] {
  try { ensure(); return JSON.parse(fs.readFileSync(progressFile,'utf8')||'[]'); } catch { return mem.items; }
}
function writeAll(list: ProgressRecord[]) {
  try { ensure(); fs.writeFileSync(progressFile, JSON.stringify(list,null,2)); } catch { mem.items = list; }
}

function blankProgress() {
  return { version: 1, calendar: [], stats: { gamesPlayedTotal: 0, gamesPlayedById: {} }, highScores: {}, stickers: [], cards: [], meta: {}, user: {} };
}

// (Card awarding moved to card-rules.ts)

export async function getUserProgress(userId: string) {
  if (useDb) {
    const rec = await prisma.progress.findUnique({ where: { userId } });
  if (!rec) return null;
  // Parse base progress JSON, then hydrate with DB-owned cards for accurate UI
  let prog: any = {};
  try { prog = JSON.parse(rec.data); } catch { prog = {}; }
  if (!prog || typeof prog !== 'object') prog = blankProgress();
  if (!prog.meta) prog.meta = {};
  if (!prog.cards) prog.cards = [];
  try {
    // Always evaluate rules; it's idempotent and ensures late awards are applied
    try { await evaluateAndAwardAll(userId, prog); } catch {}
    const userCards = await prisma.$queryRaw<{ cardId: string; awardedAt: Date }[]>`
      SELECT "cardId", "awardedAt" FROM "UserCard" WHERE "userId" = ${userId}
    `;
    // Replace local-progress cards with authoritative DB set
    prog.cards = Array.from(new Set((userCards||[]).map((uc) => uc.cardId)));
    for (const uc of userCards||[]) {
      const key = `cardAwardedAt:${uc.cardId}`;
      if (!prog.meta[key]) prog.meta[key] = new Date(uc.awardedAt).toISOString();
    }
  } catch {}
  return prog;
  }
  const list = readAll();
  return list.find(r => r.userId === userId)?.progress || null;
}
export async function saveUserProgress(userId: string, progress: any) {
  if (useDb) {
    // Ensure awarding re-run before persist
    try { applyAwarding(progress); } catch {}
  await prisma.progress.upsert({ where: { userId }, update: { data: JSON.stringify(progress) }, create: { userId, data: JSON.stringify(progress) } });
  // DB-based card awarding via rules (idempotent)
  try { await evaluateAndAwardAll(userId, progress); } catch {}
    return;
  }
  const list = readAll();
  const existing = list.find(r => r.userId === userId);
  const updatedAt = new Date().toISOString();
  try { applyAwarding(progress); } catch {}
  if (existing) { existing.progress = progress; existing.updatedAt = updatedAt; }
  else list.push({ userId, progress, updatedAt });
  writeAll(list);
}

// --- Leaderboard Helpers (simple in-memory/file or DB scan) ---
// Returns array of { userId, username, avatarId, totalGames, gamesPlayedById }
export async function listTopProgress(limit = 50): Promise<LeaderboardEntry[]> {
  if (useDb) {
  // Fetch all progress rows; select minimal user fields to remain compatible even if optional columns are missing
    const rows = await prisma.progress.findMany({ include: { user: { select: { id: true, username: true, avatarId: true } } } });
    const mapped: LeaderboardEntry[] = rows.map(r => {
      let parsed: any = {};
      try { parsed = JSON.parse(r.data); } catch {}
  const byId: Record<string, number> = parsed?.stats?.gamesPlayedById || {};
  // Match Logbook's TOTAL (9 GAMES): sum only the nine tracked IDs
  const total: number = KNOWN_GAME_IDS.reduce((acc, id) => acc + (typeof byId[id] === 'number' ? byId[id] : 0), 0);
      return {
        userId: r.userId,
        username: (r as any).user?.username || parsed?.user?.username || 'player',
        avatarId: (r as any).user?.avatarId || parsed?.user?.avatarId || null,
        totalGames: total,
        gamesPlayedById: byId as Record<string, number>
      };
    });
    return mapped.sort((a,b)=> b.totalGames - a.totalGames).slice(0, limit);
  }
  // File / memory implementation
  const list = readAll();
  // Collect unique user basics (we don't export read users here; only rely on embedded progress.user)
  const records: LeaderboardEntry[] = list.map(rec => {
    const p = rec.progress || {};
    const gamesById: Record<string, number> = p?.stats?.gamesPlayedById || {};
    const total: number = KNOWN_GAME_IDS.reduce((acc, id) => acc + (typeof gamesById[id] === 'number' ? gamesById[id] : 0), 0);
    return {
      userId: rec.userId,
      username: p?.user?.username || 'player',
      avatarId: p?.user?.avatarId || null,
      totalGames: total,
      gamesPlayedById: gamesById as Record<string, number>
    };
  });
  return records.sort((a,b)=> b.totalGames - a.totalGames).slice(0, limit);
}

// --- Additional leaderboards ---
export async function listTopStreaks(limit = 10): Promise<StreakEntry[]> {
  const collect = async (): Promise<StreakEntry[]> => {
    if (useDb) {
    const rows = await prisma.progress.findMany({ include: { user: { select: { id: true, username: true, avatarId: true } } } });
      return rows.map(r => {
        let parsed: any = {}; try { parsed = JSON.parse(r.data); } catch {}
        const streak = computeCurrentStreak(parsed);
        return {
          userId: r.userId,
      username: (r as any).user?.username || parsed?.user?.username || 'player',
      avatarId: (r as any).user?.avatarId || parsed?.user?.avatarId || null,
          streak
        };
      });
    }
    return readAll().map(rec => {
      const p = rec.progress || {};
      return {
        userId: rec.userId,
        username: p?.user?.username || 'player',
        avatarId: p?.user?.avatarId || null,
        streak: computeCurrentStreak(p)
      };
    });
  };
  return (await collect()).filter(e => e.streak > 0).sort((a,b)=> b.streak - a.streak).slice(0, limit);
}

export async function listTopTimeGame(game: 'connections'|'tictactoe', limit = 10): Promise<TimeHighScoreEntry[]> {
  const collect = async (): Promise<TimeHighScoreEntry[]> => {
    if (useDb) {
    const rows = await prisma.progress.findMany({ include: { user: { select: { id: true, username: true, avatarId: true } } } });
      return rows.map(r => {
        let parsed: any = {}; try { parsed = JSON.parse(r.data); } catch {}
        const hs = parsed?.highScores?.[game];
  return hs && hs.fromWin === true && typeof hs.bestTimeMs === 'number' ? {
          userId: r.userId,
      username: (r as any).user?.username || parsed?.user?.username || 'player',
      avatarId: (r as any).user?.avatarId || parsed?.user?.avatarId || null,
          timeMs: hs.bestTimeMs,
          updatedAt: hs.updatedAt
        } : null;
      }).filter(Boolean) as TimeHighScoreEntry[];
    }
    return readAll().map(rec => {
      const p = rec.progress || {};
      const hs = p?.highScores?.[game];
  return hs && hs.fromWin === true && typeof hs.bestTimeMs === 'number' ? {
        userId: rec.userId,
        username: p?.user?.username || 'player',
        avatarId: p?.user?.avatarId || null,
        timeMs: hs.bestTimeMs,
        updatedAt: hs.updatedAt
      } : null;
    }).filter(Boolean) as TimeHighScoreEntry[];
  };
  return (await collect()).sort((a,b)=> a.timeMs - b.timeMs).slice(0, limit);
}

export async function listTopImpostor(limit = 10): Promise<ImpostorHighScoreEntry[]> {
  const collect = async (): Promise<ImpostorHighScoreEntry[]> => {
    if (useDb) {
    const rows = await prisma.progress.findMany({ include: { user: { select: { id: true, username: true, avatarId: true } } } });
      return rows.map(r => {
        let parsed: any = {}; try { parsed = JSON.parse(r.data); } catch {}
        const hs = parsed?.highScores?.impostor;
        return hs && typeof hs.bestStreak === 'number' ? {
          userId: r.userId,
      username: (r as any).user?.username || parsed?.user?.username || 'player',
      avatarId: (r as any).user?.avatarId || parsed?.user?.avatarId || null,
          bestStreak: hs.bestStreak,
            bestScore: hs.bestScore || 0,
          updatedAt: hs.updatedAt
        } : null;
      }).filter(Boolean) as ImpostorHighScoreEntry[];
    }
    return readAll().map(rec => {
      const p = rec.progress || {};
      const hs = p?.highScores?.impostor;
      return hs && typeof hs.bestStreak === 'number' ? {
        userId: rec.userId,
        username: p?.user?.username || 'player',
        avatarId: p?.user?.avatarId || null,
        bestStreak: hs.bestStreak,
        bestScore: hs.bestScore || 0,
        updatedAt: hs.updatedAt
      } : null;
    }).filter(Boolean) as ImpostorHighScoreEntry[];
  };
  return (await collect()).sort((a,b)=> {
    if (b.bestStreak !== a.bestStreak) return b.bestStreak - a.bestStreak;
    return b.bestScore - a.bestScore;
  }).slice(0, limit);
}

export async function listTopHigherLower(limit = 10): Promise<HigherLowerHighScoreEntry[]> {
  const collect = async (): Promise<HigherLowerHighScoreEntry[]> => {
    if (useDb) {
    const rows = await prisma.progress.findMany({ include: { user: { select: { id: true, username: true, avatarId: true } } } });
      return rows.map(r => {
        let parsed: any = {}; try { parsed = JSON.parse(r.data); } catch {}
        const hs = parsed?.highScores?.higherlower;
        return hs && typeof hs.bestStreak === 'number' ? {
          userId: r.userId,
      username: (r as any).user?.username || parsed?.user?.username || 'player',
      avatarId: (r as any).user?.avatarId || parsed?.user?.avatarId || null,
          bestStreak: hs.bestStreak,
          updatedAt: hs.updatedAt
        } : null;
      }).filter(Boolean) as HigherLowerHighScoreEntry[];
    }
    return readAll().map(rec => {
      const p = rec.progress || {};
      const hs = p?.highScores?.higherlower;
      return hs && typeof hs.bestStreak === 'number' ? {
        userId: rec.userId,
        username: p?.user?.username || 'player',
        avatarId: p?.user?.avatarId || null,
        bestStreak: hs.bestStreak,
        updatedAt: hs.updatedAt
      } : null;
    }).filter(Boolean) as HigherLowerHighScoreEntry[];
  };
  return (await collect()).sort((a,b)=> b.bestStreak - a.bestStreak).slice(0, limit);
}

// XP leaderboard: order by level desc, then xpTotal desc
export async function listTopXp(limit = 10): Promise<XpEntry[]> {
  if (useDb) {
    try {
      const rows = await prisma.$queryRaw<{ id: string; username: string; avatarId: string | null; lvl: number; xp: number }[]>`
        SELECT id, username, "avatarId", COALESCE("level", 1) AS lvl, COALESCE("xpTotal", 0) AS xp
        FROM "User"
        ORDER BY "level" DESC, "xpTotal" DESC
        LIMIT ${limit}
      `;
      return rows.map(r => ({ userId: r.id, username: r.username, avatarId: r.avatarId, level: r.lvl, xpTotal: r.xp }));
    } catch {
      // Fallback: minimal select (works even if columns missing), returns defaults
      const rows = await prisma.user.findMany({ select: { id: true, username: true, avatarId: true }, take: limit });
      return rows.map(r => ({ userId: r.id, username: r.username, avatarId: (r as any).avatarId || null, level: 1, xpTotal: 0 }));
    }
  }
  // File-mode fallback using auth-store in-memory users when available
  try {
    const gg: any = globalThis as any;
    const users: any[] = gg.__AUTH_MEM__?.users || [];
    const list = users.map(u => ({
      userId: u.id,
      username: u.username || 'player',
      avatarId: u.avatarId || null,
      level: typeof u.level === 'number' ? u.level : 1,
      xpTotal: typeof u.xpTotal === 'number' ? u.xpTotal : 0
    }));
    return list.sort((a,b)=> (b.level - a.level) || (b.xpTotal - a.xpTotal)).slice(0, limit);
  } catch {
    return [];
  }
}

// TAP ONE leaderboard: best rank (lower is better), then best score
export async function listTopTapOne(limit = 10): Promise<TapOneHighScoreEntry[]> {
  const collect = async (): Promise<TapOneHighScoreEntry[]> => {
    if (useDb) {
      const rows = await prisma.progress.findMany({ include: { user: { select: { id: true, username: true, avatarId: true } } } });
      return rows.map(r => {
        let parsed: any = {}; try { parsed = JSON.parse(r.data); } catch {}
        const hs = parsed?.highScores?.tapone;
        return hs && typeof hs.bestRank === 'number' ? {
          userId: r.userId,
          username: (r as any).user?.username || parsed?.user?.username || 'player',
          avatarId: (r as any).user?.avatarId || parsed?.user?.avatarId || null,
          bestRank: hs.bestRank,
          bestScore: hs.bestScore || 0,
          bountyValue: hs.bountyValue || 0,
          updatedAt: hs.updatedAt
        } : null;
      }).filter(Boolean) as TapOneHighScoreEntry[];
    }
    return readAll().map(rec => {
      const p = rec.progress || {};
      const hs = p?.highScores?.tapone;
      return hs && typeof hs.bestRank === 'number' ? {
        userId: rec.userId,
        username: p?.user?.username || 'player',
        avatarId: p?.user?.avatarId || null,
        bestRank: hs.bestRank,
        bestScore: hs.bestScore || 0,
        bountyValue: hs.bountyValue || 0,
        updatedAt: hs.updatedAt
      } : null;
    }).filter(Boolean) as TapOneHighScoreEntry[];
  };
  return (await collect()).sort((a,b)=> {
    if (a.bestRank !== b.bestRank) return a.bestRank - b.bestRank; // lower rank = better
    return b.bestScore - a.bestScore; // higher score = better
  }).slice(0, limit);
}

// CREW QUIZ leaderboard: best score
export async function listTopCrewQuiz(limit = 10): Promise<CrewQuizHighScoreEntry[]> {
  const collect = async (): Promise<CrewQuizHighScoreEntry[]> => {
    if (useDb) {
      const rows = await prisma.progress.findMany({ include: { user: { select: { id: true, username: true, avatarId: true } } } });
      return rows.map(r => {
        let parsed: any = {}; try { parsed = JSON.parse(r.data); } catch {}
        const hs = parsed?.highScores?.crewquiz;
        return hs && typeof hs.bestScore === 'number' ? {
          userId: r.userId,
          username: (r as any).user?.username || parsed?.user?.username || 'player',
          avatarId: (r as any).user?.avatarId || parsed?.user?.avatarId || null,
          bestScore: hs.bestScore,
          completedRuns: hs.completedRuns || 0,
          updatedAt: hs.updatedAt
        } : null;
      }).filter(Boolean) as CrewQuizHighScoreEntry[];
    }
    return readAll().map(rec => {
      const p = rec.progress || {};
      const hs = p?.highScores?.crewquiz;
      return hs && typeof hs.bestScore === 'number' ? {
        userId: rec.userId,
        username: p?.user?.username || 'player',
        avatarId: p?.user?.avatarId || null,
        bestScore: hs.bestScore,
        completedRuns: hs.completedRuns || 0,
        updatedAt: hs.updatedAt
      } : null;
    }).filter(Boolean) as CrewQuizHighScoreEntry[];
  };
  return (await collect()).sort((a,b)=> b.bestScore - a.bestScore).slice(0, limit);
}

// WORDLE leaderboard: best attempts (lower is better)
export async function listTopWordle(limit = 10): Promise<WordleHighScoreEntry[]> {
  const collect = async (): Promise<WordleHighScoreEntry[]> => {
    if (useDb) {
      const rows = await prisma.progress.findMany({ include: { user: { select: { id: true, username: true, avatarId: true } } } });
      return rows.map(r => {
        let parsed: any = {}; try { parsed = JSON.parse(r.data); } catch {}
        const hs = parsed?.highScores?.wordle;
        return hs && typeof hs.bestAttempts === 'number' ? {
          userId: r.userId,
          username: (r as any).user?.username || parsed?.user?.username || 'player',
          avatarId: (r as any).user?.avatarId || parsed?.user?.avatarId || null,
          bestAttempts: hs.bestAttempts,
          longestWordLength: hs.longestWordLength || 0,
          updatedAt: hs.updatedAt
        } : null;
      }).filter(Boolean) as WordleHighScoreEntry[];
    }
    return readAll().map(rec => {
      const p = rec.progress || {};
      const hs = p?.highScores?.wordle;
      return hs && typeof hs.bestAttempts === 'number' ? {
        userId: rec.userId,
        username: p?.user?.username || 'player',
        avatarId: p?.user?.avatarId || null,
        bestAttempts: hs.bestAttempts,
        longestWordLength: hs.longestWordLength || 0,
        updatedAt: hs.updatedAt
      } : null;
    }).filter(Boolean) as WordleHighScoreEntry[];
  };
  return (await collect()).sort((a,b)=> {
    if (a.bestAttempts !== b.bestAttempts) return a.bestAttempts - b.bestAttempts; // lower = better
    return b.longestWordLength - a.longestWordLength; // longer word = harder
  }).slice(0, limit);
}

// ONEPIECEDLE leaderboard: best win attempts (lower is better)
export async function listTopOnePiecedle(limit = 10): Promise<OnePiecedleHighScoreEntry[]> {
  const collect = async (): Promise<OnePiecedleHighScoreEntry[]> => {
    if (useDb) {
      const rows = await prisma.progress.findMany({ include: { user: { select: { id: true, username: true, avatarId: true } } } });
      return rows.map(r => {
        let parsed: any = {}; try { parsed = JSON.parse(r.data); } catch {}
        const hs = parsed?.highScores?.onepiecedle;
        return hs && typeof hs.bestWinAttempts === 'number' ? {
          userId: r.userId,
          username: (r as any).user?.username || parsed?.user?.username || 'player',
          avatarId: (r as any).user?.avatarId || parsed?.user?.avatarId || null,
          bestWinAttempts: hs.bestWinAttempts,
          updatedAt: hs.updatedAt
        } : null;
      }).filter(Boolean) as OnePiecedleHighScoreEntry[];
    }
    return readAll().map(rec => {
      const p = rec.progress || {};
      const hs = p?.highScores?.onepiecedle;
      return hs && typeof hs.bestWinAttempts === 'number' ? {
        userId: rec.userId,
        username: p?.user?.username || 'player',
        avatarId: p?.user?.avatarId || null,
        bestWinAttempts: hs.bestWinAttempts,
        updatedAt: hs.updatedAt
      } : null;
    }).filter(Boolean) as OnePiecedleHighScoreEntry[];
  };
  return (await collect()).sort((a,b)=> a.bestWinAttempts - b.bestWinAttempts).slice(0, limit);
}

// MEMORY GRID leaderboard: best score (higher is better), then best time (lower is better)
export async function listTopMemoryGrid(limit = 10): Promise<MemoryGridHighScoreEntry[]> {
  const collect = async (): Promise<MemoryGridHighScoreEntry[]> => {
    if (useDb) {
      const rows = await prisma.progress.findMany({ include: { user: { select: { id: true, username: true, avatarId: true } } } });
      return rows.map(r => {
        let parsed: any = {}; try { parsed = JSON.parse(r.data); } catch {}
        const hs = parsed?.highScores?.grid;
        return hs && typeof hs.bestScore === 'number' ? {
          userId: r.userId,
          username: (r as any).user?.username || parsed?.user?.username || 'player',
          avatarId: (r as any).user?.avatarId || parsed?.user?.avatarId || null,
          bestScore: hs.bestScore,
          bestTime: hs.bestTime || 0,
          leastMoves: hs.leastMoves || 0,
          updatedAt: hs.updatedAt
        } : null;
      }).filter(Boolean) as MemoryGridHighScoreEntry[];
    }
    return readAll().map(rec => {
      const p = rec.progress || {};
      const hs = p?.highScores?.grid;
      return hs && typeof hs.bestScore === 'number' ? {
        userId: rec.userId,
        username: p?.user?.username || 'player',
        avatarId: p?.user?.avatarId || null,
        bestScore: hs.bestScore,
        bestTime: hs.bestTime || 0,
        leastMoves: hs.leastMoves || 0,
        updatedAt: hs.updatedAt
      } : null;
    }).filter(Boolean) as MemoryGridHighScoreEntry[];
  };
  return (await collect()).sort((a,b)=> {
    if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
    return a.bestTime - b.bestTime; // lower time = better
  }).slice(0, limit);
}

// Merge strategy approximates local logic: pick better highscores etc.
export function mergeProgress(server: any | null, local: any): any {
  if (!server) return local || blankProgress();
  const merged = { ...server };
  // calendar: union
  const calSet = new Set([...(server.calendar||[]), ...(local.calendar||[])]);
  merged.calendar = Array.from(calSet).sort();
  // stats: sum counts
  merged.stats = {
    gamesPlayedTotal: (server.stats?.gamesPlayedTotal||0) + (local.stats?.gamesPlayedTotal||0),
    gamesPlayedById: { ...(server.stats?.gamesPlayedById||{}), ...(local.stats?.gamesPlayedById||{}) }
  };
  // highScores: choose better per key
  merged.highScores = { ...(server.highScores||{}) };
  for (const [k,v] of Object.entries(local.highScores||{})) {
    const s = (server.highScores||{})[k];
    if (!s) merged.highScores[k] = v; else {
      // heuristic: if has bestRank choose lower rank; else if bestScore higher; else if time lower
      if (v && typeof v === 'object') {
        if ('bestRank' in v && (!('bestRank' in s) || (v as any).bestRank < (s as any).bestRank)) merged.highScores[k] = v;
        else if ('bestScore' in v && (!('bestScore' in s) || (v as any).bestScore > (s as any).bestScore)) merged.highScores[k] = v;
        else if ('bestTimeMs' in v && (!('bestTimeMs' in s) || (v as any).bestTimeMs < (s as any).bestTimeMs)) merged.highScores[k] = v;
        else if ('bestStreak' in v) {
          // For streak-based games (impostor, higherlower, etc.) choose higher streak; tie-breaker on bestScore if present
          const localStreak = (v as any).bestStreak;
          const serverStreak = (s as any).bestStreak;
            if (typeof localStreak === 'number' && (!('bestStreak' in s) || localStreak > serverStreak)) {
            merged.highScores[k] = v;
          } else if (typeof localStreak === 'number' && localStreak === serverStreak && 'bestScore' in v && (!('bestScore' in s) || (v as any).bestScore > (s as any).bestScore)) {
            merged.highScores[k] = v;
          }
        }
      }
    }
  }
  // base union then server-side awarding recomputation
  merged.stickers = Array.from(new Set([...(server.stickers||[]), ...(local.stickers||[])]));
  merged.cards = Array.from(new Set([...(server.cards||[]), ...(local.cards||[])]));
  // user profile: do NOT inherit local user fields (avoid leaking avatar/username across accounts when using same browser)
  merged.user = server.user ? { ...server.user } : {};
  // meta union (server override)
  merged.meta = { ...(local.meta||{}), ...(server.meta||{}) };
  // version keep newest
  merged.version = Math.max(server.version||1, local.version||1);
  // Re-run awarding to ensure authoritative server awarding
  applyAwarding(merged);
  return merged;
}

export async function requireUser(req: Request): Promise<string | null> {
  // Minimal cookie parse
  const cookie = req.headers.get('cookie') || '';
  const match = cookie.match(/sid=([^;]+)/);
  if (!match) return null;
  const session = await getSession(decodeURIComponent(match[1]));
  return (session as any)?.userId || null;
}

// --- Server awarding logic ---
function computeCurrentStreak(progress: any): number {
  const set = new Set(progress.calendar || []);
  let streak = 0;
  for (let i = 0; i < 400; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0,10);
    if (set.has(key)) streak++; else break;
  }
  return streak;
}

export function applyAwarding(p: any) {
  if (!p.stickers) p.stickers = [];
  if (!p.cards) p.cards = [];
  if (!p.meta) p.meta = {};
  const addSticker = (id: string) => { if (!p.stickers.includes(id)) p.stickers.push(id); };
  const streak = computeCurrentStreak(p);
  const tap = p.highScores?.tapone;
  const total = p.stats?.gamesPlayedTotal || 0;
  if (total >= 1) addSticker('first-game');
  if (total >= 10) addSticker('ten-games');
  if (total >= 50) addSticker('fifty-games');
  if (streak >= 7) addSticker('seven-day-streak');
  if (tap) {
    if (tap.bestRank <= 5) addSticker('legend-rank');
    if (tap.bestRank <= 2) addSticker('emperor-rank');
    if (tap.bestRank === 1) addSticker('pirate-king');
  }
}
