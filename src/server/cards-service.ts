import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function getAllCards() {
  return prisma.card.findMany({ orderBy: { createdAt: 'asc' } });
}

export async function getUserCards(userId: string) {
  return prisma.userCard.findMany({
    where: { userId },
    include: { card: true },
    orderBy: { awardedAt: 'asc' }
  });
}

export async function awardCards(userId: string, cardIds: string[], source: string = 'award:auto') {
  const results = [];
  for (const cardId of cardIds) {
    try {
      const uc = await prisma.userCard.upsert({
        where: { userId_cardId: { userId, cardId } },
        update: { source },
        create: { userId, cardId, source },
      });
      results.push(uc);
    } catch (e) {
      // Ignore duplicate errors
    }
  }
  return results;
}
