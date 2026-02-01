import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function tableExists(name: string) {
  try {
    const r = await prisma.$queryRawUnsafe<any[]>(`SELECT to_regclass('public."${name}"') as exists`);
    return !!r && !!r[0] && r[0].exists !== null;
  } catch { return false; }
}

// We replace reading the migration file with explicit CREATE IF NOT EXISTS statements
// to avoid issues splitting raw SQL and to work even if the migration history table is absent.
function buildBootstrapStatements(): { id: string; sql: string }[] {
  return [
    {
      id: 'create_user',
      sql: `CREATE TABLE IF NOT EXISTS "User" (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        "avatarId" TEXT,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMPTZ NOT NULL
      )`
    },
    {
      id: 'create_session',
      sql: `CREATE TABLE IF NOT EXISTS "Session" (
        id TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "expiresAt" TIMESTAMPTZ NOT NULL,
        CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"(id) ON DELETE RESTRICT ON UPDATE CASCADE
      )`
    },
    {
      id: 'create_progress',
      sql: `CREATE TABLE IF NOT EXISTS "Progress" (
        id TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL UNIQUE,
        data TEXT NOT NULL,
        "updatedAt" TIMESTAMPTZ NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT "Progress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"(id) ON DELETE RESTRICT ON UPDATE CASCADE
      )`
    },
    { id: 'idx_session_user', sql: `CREATE INDEX IF NOT EXISTS "Session_userId_idx" ON "Session"("userId")` },
    {
      id: 'create_card',
      sql: `CREATE TABLE IF NOT EXISTS "Card" (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        subtitle TEXT,
        description TEXT NOT NULL,
        "imageUrl" TEXT NOT NULL,
        rarity TEXT NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMPTZ NOT NULL
      )`
    },
    {
      id: 'create_usercard',
      sql: `CREATE TABLE IF NOT EXISTS "UserCard" (
        id TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL,
        "cardId" TEXT NOT NULL,
        "awardedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        source TEXT NOT NULL,
        meta JSONB,
        CONSTRAINT "UserCard_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "UserCard_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"(id) ON DELETE RESTRICT ON UPDATE CASCADE
      )`
    },
    {
      id: 'idx_usercard_unique',
      sql: `DO $$ BEGIN
        CREATE UNIQUE INDEX "UserCard_userId_cardId_key" ON "UserCard" ("userId", "cardId");
      EXCEPTION WHEN OTHERS THEN
        NULL;
      END $$;`
    }
  ];
}

export async function POST(req: NextRequest) {
  const url = new URL(req.url);
  const token = url.searchParams.get('token');
  if (!process.env.SESSION_SECRET || token !== process.env.SESSION_SECRET) {
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  }
  try {
    const exists = await tableExists('User');
    const stmts = buildBootstrapStatements();
    const executed: string[] = [];
    if (!exists) {
      for (const s of stmts) {
        try {
          await prisma.$executeRawUnsafe(s.sql);
          executed.push(s.id);
        } catch (e:any) {
          return NextResponse.json({ error: 'FAILED', step: s.id, detail: e?.message, executed }, { status: 500 });
        }
      }
      return NextResponse.json({ ok: true, created: executed });
    } else {
      // Even if User exists, try ensuring remaining tables/index
      for (const s of stmts.filter(x => x.id !== 'create_user')) {
        try { await prisma.$executeRawUnsafe(s.sql); executed.push(s.id); } catch {}
      }
      return NextResponse.json({ ok: true, skipped: true, ensured: executed });
    }
  } catch (e: any) {
    return NextResponse.json({ error: 'FAILED', detail: e?.message }, { status: 500 });
  }
}

// Convenience GET (same logic) so you can paste the URL in navegador.
export async function GET(req: NextRequest) {
  return POST(req);
}
