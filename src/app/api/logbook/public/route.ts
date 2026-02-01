import { NextRequest, NextResponse } from 'next/server';
import { getUserProgress } from '@/server/progress-store';
import { STICKER_DEFS as STICKERS, CARD_DEFS as CARDS, computeCurrentStreak } from '@/server/awards';
import { findUserByEmailOrUsername } from '@/server/auth-store';

export const runtime = 'nodejs';

function ok(data: any, status = 200) { return NextResponse.json({ ok: true, data }, { status }); }
function fail(message: string, status = 400) { return NextResponse.json({ ok: false, error: message }, { status }); }

// GET /api/logbook/public?username=foo
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const username = (searchParams.get('username') || '').trim().toLowerCase();
    if (!username) return fail('missing username', 400);
    const user = await findUserByEmailOrUsername(username);
    if (!user || user.username.toLowerCase() !== username) {
      return fail('not found', 404);
    }
    const progress = await getUserProgress(user.id);
    const streak = computeCurrentStreak(progress || {} as any);
    return ok({
      user: { id: user.id, username: user.username, avatarId: (user as any).avatarId || null },
      stickers: STICKERS,
      cards: CARDS,
      streak,
      progress: progress || null,
    });
  } catch (e: any) {
    return fail(e?.message || 'error', 500);
  }
}
