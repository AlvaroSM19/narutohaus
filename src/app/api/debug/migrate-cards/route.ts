import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/prisma';
import { applyAwarding } from '@/server/progress-store';

export const runtime = 'nodejs';

async function migrateCards() {
  const progresses = await prisma.progress.findMany();
  let migrated = 0;
  for (const p of progresses) {
    let data: any;
    try { data = JSON.parse(p.data); } catch { continue; }
    // Recompute awarding to ensure founder or other cards are present
    try { applyAwarding(data); } catch {}
    // If awarding changed, update Progress row to persist meta timestamps
    try { await prisma.progress.update({ where: { userId: p.userId }, data: { data: JSON.stringify(data) } }); } catch {}
    const userId = p.userId;
    const cards: string[] = Array.isArray(data.cards) ? data.cards : [];
    const meta = data.meta || {};
    for (const cardId of cards) {
      const metaKey = `cardAwardedAt:${cardId}`;
      const awardedAt = meta[metaKey] ? new Date(meta[metaKey]) : p.createdAt;
      try {
        await (prisma as any).userCard.upsert({
          where: { userId_cardId: { userId, cardId } },
          update: {},
          create: {
            userId,
            cardId,
            awardedAt,
            source: 'migration:progress-json',
            meta: {},
          },
        });
        migrated++;
      } catch (e) {
        // Duplicado, ignorar
      }
    }
  }
  return migrated;
}

export async function POST(req: NextRequest) {
  try {
    const migrated = await migrateCards();
    return NextResponse.json({ ok: true, migrated });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message || String(e) }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const migrated = await migrateCards();
    return NextResponse.json({ ok: true, migrated });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message || String(e) }, { status: 500 });
  }
}
