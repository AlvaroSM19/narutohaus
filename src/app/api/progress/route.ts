import { NextRequest, NextResponse } from 'next/server';
import { getUserProgress, mergeProgress, requireUser, saveUserProgress } from '@/server/progress-store';

export const runtime = 'nodejs';

function ok(data: any, init?: number) { return NextResponse.json({ ok: true, data }, { status: init || 200 }); }
function fail(message: string, status = 400) { return NextResponse.json({ ok: false, error: message }, { status }); }

export async function GET(req: NextRequest) {
  const userId = await requireUser(req);
  if (!userId) return fail('unauthorized', 401);
  const prog = await getUserProgress(userId) || null;
  return ok({ progress: prog });
}

export async function PUT(req: NextRequest) {
  const userId = await requireUser(req);
  if (!userId) return fail('unauthorized', 401);
  let body: any;
  try { body = await req.json(); } catch { return fail('invalid json'); }
  const clientProgress = body?.progress;
  if (!clientProgress || typeof clientProgress !== 'object') return fail('missing progress');
  const serverProgress = await getUserProgress(userId);
  const merged = mergeProgress(serverProgress, clientProgress);
  await saveUserProgress(userId, merged);
  // Return hydrated progress (includes DB-owned cards and awardedAt meta)
  const hydrated = await getUserProgress(userId);
  return ok({ progress: hydrated || merged });
}
