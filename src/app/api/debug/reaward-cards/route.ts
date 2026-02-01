import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/prisma';

// Business rules for cards under the new model
// - founder-2025: users with first calendar entry before 2025-09-01 and at least 1 game

const CUTOFF = '2025-09-01';

export async function GET(req: NextRequest) {
  try {
    const progresses = await prisma.progress.findMany({ include: { user: true } });
    let awarded = 0;
    for (const p of progresses) {
      let data: any; try { data = JSON.parse(p.data); } catch { continue; }
      const total = data?.stats?.gamesPlayedTotal || 0;
      const earliest = (data?.calendar || []).slice().sort()[0];
      const qualifiesFounder = total >= 1 && earliest && earliest < CUTOFF;

      // Clean old JSON-based cards and meta keys
      let changed = false;
      if (Array.isArray(data.cards) && data.cards.length > 0) { data.cards = []; changed = true; }
      if (data.meta) {
        for (const k of Object.keys(data.meta)) {
          if (k.startsWith('cardAwardedAt:')) { delete data.meta[k]; changed = true; }
        }
      }
      if (changed) {
        try { await prisma.progress.update({ where: { userId: p.userId }, data: { data: JSON.stringify(data) } }); } catch {}
      }

      if (qualifiesFounder) {
        try {
          await (prisma as any).userCard.upsert({
            where: { userId_cardId: { userId: p.userId, cardId: 'founder-2025' } },
            update: {},
            create: {
              userId: p.userId,
              cardId: 'founder-2025',
              awardedAt: new Date(earliest),
              source: 'reaward:founder-2025',
              meta: {},
            }
          });
          awarded++;
        } catch {}
      }
    }
    return NextResponse.json({ ok: true, awarded });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message || String(e) }, { status: 500 });
  }
}
