import { NextRequest, NextResponse } from 'next/server';
import { destroySession } from '@/server/auth-store';
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const sid = req.cookies.get('sid')?.value;
  if (sid) await destroySession(sid);
  const res = NextResponse.json({ ok: true });
  const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0];
  const secure = forwardedProto ? forwardedProto === 'https' : process.env.NODE_ENV === 'production';
  res.cookies.set('sid', '', { path:'/', maxAge:0, secure });
  return res;
}
