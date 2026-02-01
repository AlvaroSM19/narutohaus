import { NextRequest, NextResponse } from 'next/server';
import { listTopProgress, requireUser } from '@/server/progress-store';
import { findUserById } from '@/server/auth-store';

export const runtime = 'nodejs';

function ok(data: any, status = 200) { return NextResponse.json({ ok: true, data }, { status }); }
function fail(message: string, status = 400) { return NextResponse.json({ ok: false, error: message }, { status }); }

// Public leaderboard (no auth required for viewing)
export async function GET(_req: NextRequest) {
  try {
  const top = await listTopProgress(10);
    // Optionally enrich with canonical username/avatar from auth store (DB may already supply)
    // (In file mode progress may lack username if user never set one; skip heavy lookups to keep simple)
    return ok({ leaderboard: top });
  } catch (e:any) {
    console.error('[leaderboard:get:error]', e);
  return ok({ leaderboard: [] }, 200);
  }
}
