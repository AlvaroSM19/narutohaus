import { NextRequest, NextResponse } from 'next/server';
import { getSession, updateUser, publicUser } from '@/server/auth-store';
export const runtime = 'nodejs';

export async function PATCH(req: NextRequest) {
  const sid = req.cookies.get('sid')?.value;
  if (!sid) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const session = await getSession(sid);
  if (!session) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 }); }
  const { username, avatarId } = body || {};
  if (username) {
    return NextResponse.json({ error: 'USERNAME_IMMUTABLE' }, { status: 400 });
  }
  if (avatarId === undefined) return NextResponse.json({ error: 'NO_FIELDS' }, { status: 400 });
  try {
  const updated = await updateUser(session.userId, { avatarId });
    if (!updated) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    return NextResponse.json({ user: publicUser(updated) });
  } catch (e:any) {
    if (e?.message === 'USERNAME_EXISTS') return NextResponse.json({ error: 'USERNAME_EXISTS' }, { status: 409 });
    return NextResponse.json({ error: 'SERVER_ERROR' }, { status: 500 });
  }
}
