import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Step = { id: string; sql: string };

function steps(): Step[] {
  return [
    // User XP columns
    { id: 'user_add_xpTotal', sql: `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "xpTotal" INTEGER NOT NULL DEFAULT 0` },
    { id: 'user_add_level', sql: `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "level" INTEGER NOT NULL DEFAULT 1` },
    { id: 'user_add_lastLevelUpAt', sql: `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "lastLevelUpAt" TIMESTAMPTZ` },
    // XpEvent table + indexes
    { id: 'create_xpevent', sql: `CREATE TABLE IF NOT EXISTS "XpEvent" (
      id TEXT PRIMARY KEY,
      "userId" TEXT NOT NULL,
      kind TEXT NOT NULL,
      amount INTEGER NOT NULL,
      meta JSONB,
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CONSTRAINT "XpEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"(id) ON DELETE RESTRICT ON UPDATE CASCADE
    )` },
    { id: 'idx_xpevent_user_created', sql: `CREATE INDEX IF NOT EXISTS "XpEvent_userId_createdAt_idx" ON "XpEvent"("userId", "createdAt")` },
    { id: 'idx_xpevent_user_kind_created', sql: `CREATE INDEX IF NOT EXISTS "XpEvent_userId_kind_createdAt_idx" ON "XpEvent"("userId", kind, "createdAt")` },
    // RewardGrant table + index
    { id: 'create_rewardgrant', sql: `CREATE TABLE IF NOT EXISTS "RewardGrant" (
      id TEXT PRIMARY KEY,
      "userId" TEXT NOT NULL,
      "rewardType" TEXT NOT NULL,
      "refId" TEXT,
      meta JSONB,
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CONSTRAINT "RewardGrant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"(id) ON DELETE RESTRICT ON UPDATE CASCADE
    )` },
    { id: 'idx_reward_user_created', sql: `CREATE INDEX IF NOT EXISTS "RewardGrant_userId_createdAt_idx" ON "RewardGrant"("userId", "createdAt")` },
  ];
}

async function runSteps(all: Step[]) {
  const executed: string[] = [];
  for (const s of all) {
    try {
      await prisma.$executeRawUnsafe(s.sql);
      executed.push(s.id);
    } catch (e: any) {
      return { ok: false as const, executed, failedAt: s.id, error: e?.message || String(e) };
    }
  }
  return { ok: true as const, executed };
}

export async function POST(req: NextRequest) {
  const url = new URL(req.url);
  const token = url.searchParams.get('token');
  if (!process.env.SESSION_SECRET || token !== process.env.SESSION_SECRET) {
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  }
  const res = await runSteps(steps());
  if (!(res as any).ok) return NextResponse.json(res, { status: 500 });
  return NextResponse.json(res);
}

export async function GET(req: NextRequest) { return POST(req); }
