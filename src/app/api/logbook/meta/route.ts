import { NextRequest, NextResponse } from 'next/server';
import { getUserProgress } from '@/server/progress-store';
import { STICKER_DEFS, CARD_DEFS, computeCurrentStreak } from '@/server/awards';
import { getSession } from '@/server/auth-store';

export async function GET(req:NextRequest){
  try{
    // extract sid cookie manually (auth-store expects id)
    const cookie = req.headers.get('cookie') || ''; const m = cookie.match(/sid=([^;]+)/); const sid = m ? decodeURIComponent(m[1]) : null;
    const session = sid ? await getSession(sid) : undefined;
    if(!session){
      return NextResponse.json({stickers:STICKER_DEFS,cards:CARD_DEFS,streak:0,progress:null}, {status:200});
    }
    const progress=await getUserProgress(session.userId);
    const streak=computeCurrentStreak(progress||{});
    return NextResponse.json({stickers:STICKER_DEFS,cards:CARD_DEFS,streak,progress});
  }catch(e:any){
    return NextResponse.json({error:'failed',message:e?.message||'error'},{status:500});
  }
}
