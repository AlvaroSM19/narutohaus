"use client";
import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { getAllCharacters } from '@/lib/anime-data';

interface Entry { userId: string; username: string; avatarId: string | null; totalGames?: number; gamesPlayedById?: Record<string, number>; level?: number; xpTotal?: number }

type FilterType = 'xp'|'tapone'|'higherlower'|'connections'|'tictactoe'|'impostor'|'crewquiz'|'grid'|'onepiecedle'|'wordle'|'streak'|'hs_connections'|'hs_tictactoe'|'hs_impostor'|'hs_higherlower'|'hs_tapone'|'hs_crewquiz'|'hs_wordle'|'hs_onepiecedle'|'hs_memorygrid';

export default function LeaderboardPage(){
  const [data,setData]=useState<Entry[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState<string|null>(null);
  const [filter,setFilter]=useState<FilterType>('xp');
  const [extra,setExtra]=useState<any[]>([]);

  useEffect(()=>{ (async()=>{
  try{ setLoading(true); const r=await fetch('/api/leaderboard',{cache:'no-store'}); const j=await r.json(); if(!r.ok||!j?.ok){ throw new Error(j?.error||'failed'); } setData(j.data.leaderboard||[]); }
    catch(e:any){ setError(e.message||'Error'); }
    finally{ setLoading(false); }
  })(); },[]);

  const ranked = useMemo(()=>{
    const sorted=[...data].sort((a,b)=>{
  if(filter==='xp') return (b.level??0)-(a.level??0) || (b.xpTotal??0)-(a.xpTotal??0);
      if(filter==='streak' || filter.startsWith('hs_')) return 0; // handled separately
  return (b.gamesPlayedById?.[filter]||0) - (a.gamesPlayedById?.[filter]||0);
    });
  return sorted.map((e,i)=>({...e, rank:i+1})).slice(0,10);
  },[data,filter]);

  // Fetch extra leaderboards (streak + high score) when selected
  useEffect(()=>{
    if(filter==='streak' || filter.startsWith('hs_') || filter==='xp'){
      const map: Record<string,string>={
        streak:'streak',
        hs_connections:'connections',
        hs_tictactoe:'tictactoe',
        hs_impostor:'impostor',
        hs_higherlower:'higherlower',
        hs_tapone:'tapone',
        hs_crewquiz:'crewquiz',
        hs_wordle:'wordle',
        hs_onepiecedle:'onepiecedle',
        hs_memorygrid:'memorygrid',
        xp:'xp'
      };
      const type = map[filter];
      if(!type) return;
      (async()=>{
        try { const r=await fetch(`/api/leaderboards?type=${type}`,{cache:'no-store'}); const j=await r.json(); if(r.ok&&j.ok){ setExtra(j.data.entries||[]);} else { setExtra([]);} } catch { setExtra([]);} 
      })();
    } else {
      setExtra([]);
    }
  },[filter]);

  const characters = getAllCharacters();
  const getAvatar = (id:string|null)=>{ if(!id) return '/favicon.svg'; const c=characters.find(c=>c.id===id); return c?.imageUrl || '/favicon.svg'; };
  // Current authenticated user (lightweight fetch, optional; ignore errors)
  const [me,setMe]=useState<{id:string}|null>(null);
  useEffect(()=>{ (async()=>{ try{ const r=await fetch('/api/auth/me',{cache:'no-store'}); if(r.ok){ const j=await r.json(); if(j?.user?.id) setMe({id:j.user.id}); } } catch{} })(); },[]);

  return (
    <div className="min-h-screen relative">
      <div className="fixed inset-0 pointer-events-none bg-gradient-to-b from-black/70 via-black/60 to-black/80 -z-10" />
      <div className="container mx-auto px-4 py-10 space-y-10">
        <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
          <div>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-wide bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 bg-clip-text text-transparent drop-shadow-[0_0_18px_rgba(255,200,90,0.3)] leading-tight">Leaderboard</h1>
            <p className="text-amber-200/80 mt-3 max-w-xl text-sm md:text-base font-medium">Top players ranked by XP, high scores, and streaks.</p>
          </div>
          <div className="flex flex-col gap-4 items-start w-full">
            <div className="flex flex-wrap gap-2">
              {[
                {id:'xp', label:'🏆 XP Level'},
                {id:'streak', label:'🔥 Day Streak'},
                {id:'hs_tapone', label:'👑 TAP ONE'},
                {id:'hs_connections', label:'⏱️ Connections'},
                {id:'hs_tictactoe', label:'⏱️ TicTacToe'},
                {id:'hs_impostor', label:'🎭 Impostor'},
                {id:'hs_higherlower', label:'📈 Higher/Lower'},
                {id:'hs_crewquiz', label:'❓ Crew Quiz'},
                {id:'hs_wordle', label:'📝 Wordle'},
                {id:'hs_onepiecedle', label:'🏴‍☠️ OnePiecedle'},
                {id:'hs_memorygrid', label:'🧠 Memory Grid'}
              ].map(b=>{
                const active = filter===b.id;
                return (
                  <button
                    key={b.id}
                    onClick={()=> setFilter(b.id as any)}
                    className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold tracking-wide border transition shadow ${active? 'bg-amber-500/25 text-amber-100 border-amber-400/60 shadow-amber-500/30':'bg-slate-800/60 text-amber-200/70 border-amber-600/30 hover:text-amber-100 hover:bg-slate-700/60'} `}
                  >{b.label}</button>
                );
              })}
            </div>
            <div className="flex gap-3 flex-wrap">
              <Link href="/" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm bg-gradient-to-br from-amber-500 via-yellow-500 to-amber-600 text-black shadow shadow-black/40 hover:brightness-110 transition">⛵ Back</Link>
            </div>
          </div>
        </header>
        <section>
          {loading && <div className="text-amber-300/70 text-sm">Loading leaderboard…</div>}
          {error && <div className="text-red-400 text-sm">{error}</div>}
          {!loading && !error && filter!=='streak' && !filter.startsWith('hs_') && filter!=='xp' && (
            <div className="overflow-x-auto rounded-xl border border-amber-700/40 bg-[#101b24]/60 backdrop-blur-sm shadow shadow-black/40">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide text-amber-300/70 bg-amber-900/20">
                    <th className="px-3 py-2 font-bold">Rank</th>
                    <th className="px-3 py-2 font-bold">Player</th>
                    <th className="px-3 py-2 font-bold whitespace-nowrap">Total</th>
                    <th className="px-3 py-2 font-bold">Tap</th>
                    <th className="px-3 py-2 font-bold">HL</th>
                    <th className="px-3 py-2 font-bold">Conn</th>
                    <th className="px-3 py-2 font-bold">TTT</th>
                    <th className="px-3 py-2 font-bold">Imp</th>
                    <th className="px-3 py-2 font-bold">Quiz</th>
                    <th className="px-3 py-2 font-bold">Grid</th>
                    <th className="px-3 py-2 font-bold">Piecedle</th>
                    <th className="px-3 py-2 font-bold">Wordle</th>
                  </tr>
                </thead>
                <tbody>
                  {ranked.length === 0 && (
                    <tr><td colSpan={12} className="px-4 py-6 text-center text-amber-300/50">No players yet.</td></tr>
                  )}
                  {ranked.map(e => {
                    const isMe = me && me.id===e.userId;
                    return (
                      <tr key={e.userId} className={`border-t border-amber-700/30 hover:bg-amber-800/10 ${isMe? 'relative ring-1 ring-amber-400/60 bg-amber-900/10':''}`}>
                        <td className="px-3 py-2 font-black text-amber-200">#{e.rank}</td>
                        <td className="px-3 py-2 flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-lg overflow-hidden ring-2 ${isMe? 'ring-emerald-400/70':'ring-amber-500/40'} bg-slate-800 flex-shrink-0`}>
                            <img src={getAvatar(e.avatarId)} alt={e.username} className="object-cover w-full h-full" />
                          </div>
                          <div className="flex flex-col leading-tight">
                            <Link href={`/logbook/${encodeURIComponent(e.username||'player')}`} className={`font-bold text-sm ${isMe? 'text-emerald-200':'text-amber-100'} hover:underline`}>
                              {(e.username||'player').toUpperCase()}
                            </Link>
                          </div>
                        </td>
        <td className={`px-3 py-2 font-bold text-amber-100/80`}>{e.totalGames ?? 0}</td>
        <td className={`px-3 py-2 ${filter==='tapone'?'text-emerald-300 font-bold':'text-amber-100/70'}`}>{e.gamesPlayedById?.tapone||0}</td>
        <td className={`px-3 py-2 ${filter==='higherlower'?'text-emerald-300 font-bold':'text-amber-100/70'}`}>{e.gamesPlayedById?.higherlower||0}</td>
        <td className={`px-3 py-2 ${filter==='connections'?'text-emerald-300 font-bold':'text-amber-100/70'}`}>{e.gamesPlayedById?.connections||0}</td>
        <td className={`px-3 py-2 ${filter==='tictactoe'?'text-emerald-300 font-bold':'text-amber-100/70'}`}>{e.gamesPlayedById?.tictactoe||0}</td>
        <td className={`px-3 py-2 ${filter==='impostor'?'text-emerald-300 font-bold':'text-amber-100/70'}`}>{e.gamesPlayedById?.impostor||0}</td>
        <td className={`px-3 py-2 ${filter==='crewquiz'?'text-emerald-300 font-bold':'text-amber-100/70'}`}>{e.gamesPlayedById?.crewquiz||0}</td>
        <td className={`px-3 py-2 ${filter==='grid'?'text-emerald-300 font-bold':'text-amber-100/70'}`}>{e.gamesPlayedById?.grid||0}</td>
        <td className={`px-3 py-2 ${filter==='onepiecedle'?'text-emerald-300 font-bold':'text-amber-100/70'}`}>{e.gamesPlayedById?.onepiecedle||0}</td>
        <td className={`px-3 py-2 ${filter==='wordle'?'text-emerald-300 font-bold':'text-amber-100/70'}`}>{e.gamesPlayedById?.wordle||0}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
      {!loading && !error && (filter==='streak' || filter.startsWith('hs_') || filter==='xp') && (
            <div className="overflow-x-auto rounded-xl border border-amber-700/40 bg-[#101b24]/60 backdrop-blur-sm shadow shadow-black/40">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide text-amber-300/70 bg-amber-900/20">
                    <th className="px-3 py-2 font-bold">Rank</th>
                    <th className="px-3 py-2 font-bold">Player</th>
                    {filter==='streak' && <th className="px-3 py-2 font-bold">🔥 Day Streak</th>}
                    {filter==='hs_connections' && <th className="px-3 py-2 font-bold">⏱️ Best Time</th>}
                    {filter==='hs_tictactoe' && <th className="px-3 py-2 font-bold">⏱️ Best Time</th>}
                    {filter==='hs_impostor' && <><th className="px-3 py-2 font-bold">🎯 Best Streak</th><th className="px-3 py-2 font-bold">Score</th></>}
                    {filter==='hs_higherlower' && <th className="px-3 py-2 font-bold">📈 Best Streak</th>}
                    {filter==='hs_tapone' && <><th className="px-3 py-2 font-bold">👑 Best Rank</th><th className="px-3 py-2 font-bold">Score</th><th className="px-3 py-2 font-bold">Bounty</th></>}
                    {filter==='hs_crewquiz' && <><th className="px-3 py-2 font-bold">❓ Best Score</th><th className="px-3 py-2 font-bold">Completed</th></>}
                    {filter==='hs_wordle' && <><th className="px-3 py-2 font-bold">📝 Best Attempts</th><th className="px-3 py-2 font-bold">Longest Word</th></>}
                    {filter==='hs_onepiecedle' && <th className="px-3 py-2 font-bold">🏴‍☠️ Best Attempts</th>}
                    {filter==='hs_memorygrid' && <><th className="px-3 py-2 font-bold">🧠 Best Score</th><th className="px-3 py-2 font-bold">Best Time</th><th className="px-3 py-2 font-bold">Moves</th></>}
                    {filter==='xp' && <><th className="px-3 py-2 font-bold">🏆 Level</th><th className="px-3 py-2 font-bold">XP Total</th></>}
                  </tr>
                </thead>
                <tbody>
                  {extra.length===0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-amber-300/50">No entries yet. Be the first!</td></tr>}
                  {extra.map((e:any,i:number)=>{
                    const isMe = me && me.id===e.userId;
                    return (
                      <tr key={e.userId} className={`border-t border-amber-700/30 hover:bg-amber-800/10 ${isMe? 'relative ring-1 ring-amber-400/60 bg-amber-900/10':''}`}> 
                        <td className="px-3 py-2 font-black text-amber-200">#{i+1}</td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-lg overflow-hidden ring-2 ${isMe?'ring-emerald-400/70':'ring-amber-500/40'} bg-slate-800 flex-shrink-0`}>
                              <img src={getAvatar(e.avatarId)} alt={e.username} className="object-cover w-full h-full" />
                            </div>
                            <div className="flex flex-col leading-tight">
                              <Link href={`/logbook/${encodeURIComponent(e.username||'player')}`} className={`font-bold text-sm ${(isMe?'text-emerald-200':'text-amber-100')} hover:underline`}>
                                {(e.username||'player').toUpperCase()}
                              </Link>
                            </div>
                          </div>
                        </td>
                        {filter==='streak' && <td className="px-3 py-2 font-semibold text-emerald-300">{e.streak} days</td>}
                        {filter==='hs_connections' && <td className="px-3 py-2 font-semibold text-emerald-300">{(e.timeMs/1000).toFixed(2)}s</td>}
                        {filter==='hs_tictactoe' && <td className="px-3 py-2 font-semibold text-emerald-300">{(e.timeMs/1000).toFixed(2)}s</td>}
                        {filter==='hs_impostor' && <><td className="px-3 py-2 font-semibold text-emerald-300">{e.bestStreak}</td><td className="px-3 py-2 text-amber-100/70">{e.bestScore}</td></>}
                        {filter==='hs_higherlower' && <td className="px-3 py-2 font-semibold text-emerald-300">{e.bestStreak}</td>}
                        {filter==='hs_tapone' && <><td className="px-3 py-2 font-semibold text-emerald-300">#{e.bestRank}</td><td className="px-3 py-2 text-amber-100/70">{e.bestScore?.toLocaleString()}</td><td className="px-3 py-2 text-amber-100/70">฿{e.bountyValue?.toLocaleString()}</td></>}
                        {filter==='hs_crewquiz' && <><td className="px-3 py-2 font-semibold text-emerald-300">{e.bestScore}</td><td className="px-3 py-2 text-amber-100/70">{e.completedRuns}x</td></>}
                        {filter==='hs_wordle' && <><td className="px-3 py-2 font-semibold text-emerald-300">{e.bestAttempts}</td><td className="px-3 py-2 text-amber-100/70">{e.longestWordLength} chars</td></>}
                        {filter==='hs_onepiecedle' && <td className="px-3 py-2 font-semibold text-emerald-300">{e.bestWinAttempts}</td>}
                        {filter==='hs_memorygrid' && <><td className="px-3 py-2 font-semibold text-emerald-300">{e.bestScore}</td><td className="px-3 py-2 text-amber-100/70">{(e.bestTime/1000).toFixed(1)}s</td><td className="px-3 py-2 text-amber-100/70">{e.leastMoves}</td></>}
                        {filter==='xp' && <><td className="px-3 py-2 font-semibold text-emerald-300">{e.level}</td><td className="px-3 py-2 text-amber-100/70">{e.xpTotal?.toLocaleString()}</td></>}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="text-[11px] text-amber-300/50 max-w-2xl">
          <p>Counts reflect synced sessions (local-only play not logged unless user signs in). Updates when page loads; live realtime coming later.</p>
        </section>
      </div>
    </div>
  );
}
