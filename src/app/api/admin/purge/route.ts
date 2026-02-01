import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { prisma } from '@/server/prisma';

export const runtime = 'nodejs';

// VERY DANGEROUS: Dev-only purge endpoint. Protect in production!
export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  }
  const confirm = req.nextUrl.searchParams.get('confirm');
  if (confirm !== 'YES') {
    return NextResponse.json({ error: 'MISSING_CONFIRM', hint: "Append ?confirm=YES" }, { status: 400 });
  }
  const results: any = { mode: process.env.NODE_ENV };
  // Try DB first
  try {
    await prisma.session.deleteMany({});
    await prisma.progress.deleteMany({});
    await prisma.user.deleteMany({});
    results.db = 'cleared';
  } catch (e) {
    results.db = 'skip:' + (e as any)?.message;
  }
  // Remove file-based fallbacks (.data)
  try {
    const dataDir = path.join(process.cwd(), '.data');
    if (fs.existsSync(dataDir)) {
      const entries = fs.readdirSync(dataDir);
      for (const f of entries) fs.rmSync(path.join(dataDir,f), { force: true });
      results.files = 'removed';
    } else results.files = 'none';
  } catch (e) { results.files = 'error:' + (e as any)?.message; }
  return NextResponse.json({ ok: true, results });
}
