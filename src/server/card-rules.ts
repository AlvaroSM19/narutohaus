import { prisma } from './prisma';
import { CARD_DEFS } from './awards';

export type EvaluateResult = { qualifies: boolean; awardedAt?: Date; source: string };

async function ensureCardRow(cardId: string) {
  const def = CARD_DEFS[cardId];
  if (!def) return;
  await prisma.$executeRaw`INSERT INTO "Card" (id, title, subtitle, description, "imageUrl", rarity, "updatedAt")
    VALUES (${cardId}, ${def.title}, ${def.subtitle || null}, ${def.description}, ${def.imageUrl}, ${def.rarity}, NOW())
    ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title, subtitle=EXCLUDED.subtitle, description=EXCLUDED.description, "imageUrl"=EXCLUDED."imageUrl", rarity=EXCLUDED.rarity, "updatedAt"=NOW()`;
}

// Use Prisma to avoid JSON casting issues and rely on the unique (userId, cardId) constraint for idempotency
async function awardUserCardRaw(userId: string, cardId: string, awardedAt: Date, source: string, meta: any = {}) {
  try {
    await (prisma as any).userCard.upsert({
      where: { userId_cardId: { userId, cardId } },
      update: {},
      create: { userId, cardId, awardedAt, source, meta: meta ?? {} },
    });
  } catch (e) {
    // Swallow to keep awarding idempotent; callers already guard with try/catch
  }
}

function computeEarliestDateString(progress: any): string | null {
  const cal = Array.isArray(progress?.calendar) ? [...progress.calendar] : [];
  cal.sort();
  return cal.length > 0 ? cal[0] : null; // YYYY-MM-DD
}

function estimateTotalGames(p: any): number {
  const a = Number(p?.stats?.gamesPlayedTotal) || 0;
  const b = p?.stats?.gamesPlayedById ? Object.values(p.stats.gamesPlayedById).reduce((x: number, y: any) => x + (typeof y === 'number' ? y : 0), 0) : 0;
  const c = Array.isArray(p?.calendar) ? p.calendar.length : 0;
  return Math.max(a, b, c);
}

async function founder2025Rule(userId: string, progress: any) {
  if (estimateTotalGames(progress) < 1) return null;
  // Prefer string comparison (YYYY-MM-DD) like the reaward endpoint to avoid timezone parsing differences
  let earliestStr = computeEarliestDateString(progress);
  if (!earliestStr) {
    try {
      const rec = await prisma.progress.findUnique({ where: { userId } });
      if (rec?.createdAt) {
        // Convert createdAt to YYYY-MM-DD
        earliestStr = new Date(rec.createdAt).toISOString().slice(0, 10);
      }
    } catch {}
  }
  const cutoffStr = '2025-09-01';
  if (earliestStr && earliestStr < cutoffStr) {
    // Award at midnight UTC for that day to be deterministic
    const awardedAt = new Date(`${earliestStr}T00:00:00Z`);
    return { qualifies: true, awardedAt, source: 'rule:founder-2025' } as const;
  }
  return null;
}

const RULES = [
  { cardId: 'founder-2025', eval: founder2025Rule },
] as const;

export async function evaluateAndAwardAll(userId: string, progress: any) {
  for (const rule of RULES) {
    const res = await rule.eval(userId, progress);
    if (res?.qualifies && res.awardedAt) {
      await ensureCardRow(rule.cardId);
      await awardUserCardRaw(userId, rule.cardId, res.awardedAt, res.source);
    }
  }
}

// --- Additional rules ---
async function adminRule(userId: string, _progress: any) {
  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    const name = user?.username?.trim().toLowerCase();
    if (name === 'admin') {
      const awardedAt = new Date();
      return { qualifies: true, awardedAt, source: 'rule:admin' } as const;
    }
  } catch {}
  return null;
}

// Extend rules array at the end to avoid changing earlier logic
(RULES as any).push({ cardId: 'admin', eval: adminRule });

// --- Level milestone rules ---
async function ensureUserLevel(userId: string): Promise<number | null> {
  try {
    const u: any = await (prisma as any).user.findUnique({ where: { id: userId } });
    const lvl = (u && typeof u.level === 'number') ? u.level : null;
    return lvl;
  } catch {
    return null;
  }
}

async function levelAtLeastRule(userId: string, _progress: any, minLevel: number, src: string) {
  const lvl = await ensureUserLevel(userId);
  if (lvl != null && lvl >= minLevel) {
    return { qualifies: true, awardedAt: new Date(), source: src } as const;
  }
  return null;
}

(RULES as any).push({ cardId: 'level-2-chopper', eval: (uid: string, p: any) => levelAtLeastRule(uid, p, 2, 'rule:level-2') });
(RULES as any).push({ cardId: 'level-5-bonclay', eval: (uid: string, p: any) => levelAtLeastRule(uid, p, 5, 'rule:level-5') });
(RULES as any).push({ cardId: 'level-10-bellamy', eval: (uid: string, p: any) => levelAtLeastRule(uid, p, 10, 'rule:level-10') });
