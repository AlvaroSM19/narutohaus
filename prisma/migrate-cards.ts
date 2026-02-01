import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const progresses = await prisma.progress.findMany();
  let migrated = 0;
  for (const p of progresses) {
    let data: any;
    try { data = JSON.parse(p.data); } catch { continue; }
    const userId = p.userId;
    const cards: string[] = Array.isArray(data.cards) ? data.cards : [];
    const meta = data.meta || {};
    for (const cardId of cards) {
      // Buscar fecha de meta si existe
      const metaKey = `cardAwardedAt:${cardId}`;
      const awardedAt = meta[metaKey] ? new Date(meta[metaKey]) : p.createdAt;
      try {
        await prisma.userCard.upsert({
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
  console.log(`Migrated ${migrated} cards to UserCard.`);
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
