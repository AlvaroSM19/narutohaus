import { NextRequest, NextResponse } from 'next/server';
import { listTopStreaks, listTopTimeGame, listTopImpostor, listTopHigherLower, listTopXp, listTopTapOne, listTopCrewQuiz, listTopWordle, listTopOnePiecedle, listTopMemoryGrid } from '@/server/progress-store';

export const runtime = 'nodejs';

function ok(data: any, status = 200) { return NextResponse.json({ ok: true, data }, { status }); }
function fail(message: string, status = 400) { return NextResponse.json({ ok: false, error: message }, { status }); }

// GET /api/leaderboards?type=streak|connections|tictactoe|impostor|higherlower|xp|tapone|crewquiz|wordle|onepiecedle|memorygrid
export async function GET(req: NextRequest){
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type') || 'streak';
    switch(type){
      case 'streak': {
        const rows = await listTopStreaks(10);
        return ok({ type, entries: rows });
      }
      case 'connections': {
        const rows = await listTopTimeGame('connections', 10);
        return ok({ type, entries: rows });
      }
      case 'tictactoe': {
        const rows = await listTopTimeGame('tictactoe', 10);
        return ok({ type, entries: rows });
      }
      case 'impostor': {
        const rows = await listTopImpostor(10);
        return ok({ type, entries: rows });
      }
      case 'higherlower': {
        const rows = await listTopHigherLower(10);
        return ok({ type, entries: rows });
      }
      case 'xp': {
        const rows = await listTopXp(10);
        return ok({ type, entries: rows });
      }
      case 'tapone': {
        const rows = await listTopTapOne(10);
        return ok({ type, entries: rows });
      }
      case 'crewquiz': {
        const rows = await listTopCrewQuiz(10);
        return ok({ type, entries: rows });
      }
      case 'wordle': {
        const rows = await listTopWordle(10);
        return ok({ type, entries: rows });
      }
      case 'onepiecedle': {
        const rows = await listTopOnePiecedle(10);
        return ok({ type, entries: rows });
      }
      case 'memorygrid': {
        const rows = await listTopMemoryGrid(10);
        return ok({ type, entries: rows });
      }
      default:
        return fail('unsupported leaderboard', 400);
    }
  } catch (e:any) {
    console.error('[leaderboards:error]', e);
    return fail('internal', 500);
  }
}
