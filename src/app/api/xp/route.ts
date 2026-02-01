import { NextRequest, NextResponse } from 'next/server';
import { requireUser } from '@/server/progress-store';
import { getXpSummary, grantXp } from '@/server/xp-service';

export const runtime = 'nodejs';

function ok(data: any, init?: number) { return NextResponse.json({ ok: true, data }, { status: init || 200 }); }
function fail(message: string, status = 400) { return NextResponse.json({ ok: false, error: message }, { status }); }

export async function GET(req: NextRequest) {
  try {
    const userId = await requireUser(req);
    if (!userId) return fail('unauthorized', 401);
    const summary = await getXpSummary(userId);
    return ok(summary);
  } catch (e:any) {
    console.error('[xp:get]', e);
    return fail('internal', 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const userId = await requireUser(req);
    if (!userId) return fail('unauthorized', 401);
    let body: any; try { body = await req.json(); } catch { return fail('invalid json'); }
    const { amount, kind, meta } = body || {};
    if (typeof amount !== 'number' || !kind) return fail('missing fields');
    const res = await grantXp(userId, Math.floor(amount), String(kind), meta);
    return ok(res);
  } catch (e:any) {
    console.error('[xp:post]', e);
    return fail('internal', 500);
  }
}
