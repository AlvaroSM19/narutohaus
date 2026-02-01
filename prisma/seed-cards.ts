import { PrismaClient } from '@prisma/client';
import { CARD_DEFS } from '../src/server/awards';

const prisma = new PrismaClient();

async function main() {
  for (const [id, def] of Object.entries(CARD_DEFS)) {
    await prisma.card.upsert({
      where: { id },
      update: {
        title: def.title,
        subtitle: def.subtitle || null,
        description: def.description,
        imageUrl: def.imageUrl,
        rarity: def.rarity,
      },
      create: {
        id,
        title: def.title,
        subtitle: def.subtitle || null,
        description: def.description,
        imageUrl: def.imageUrl,
        rarity: def.rarity,
      }
    });
  }
  console.log('Seeded cards:', Object.keys(CARD_DEFS));
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
