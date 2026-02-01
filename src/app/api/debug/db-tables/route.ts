import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/prisma';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
  const tables = await (prisma as any).$queryRawUnsafe(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name"
    );
    const names = tables.map((t: any) => t.table_name);
    return NextResponse.json({ ok: true, tables: names });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message || String(e) }, { status: 500 });
  }
}
