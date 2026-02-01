import { NextResponse } from 'next/server';
import { prisma } from '@/server/prisma';

export const runtime='nodejs';
export const dynamic='force-dynamic';

export async function GET(){
  try {
    const now = await prisma.$queryRaw`SELECT NOW() as now` as any;
    // count users & sessions quickly (may fail if tables missing)
    const users = await prisma.user.count().catch(()=>-1);
    const sessions = await prisma.session.count().catch(()=>-1);
    return NextResponse.json({ ok:true, dbTime: now?.[0]?.now, users, sessions });
  } catch (e:any) {
    return NextResponse.json({ ok:false, error:e?.message }, { status:500 });
  }
}
