"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';

type Tab = 'streak'|'connections'|'tictactoe'|'impostor';

interface StreakEntry { userId: string; username: string; avatarId: string|null; streak: number }
interface TimeEntry { userId: string; username: string; avatarId: string|null; timeMs: number }
interface ImpostorEntry { userId: string; username: string; avatarId: string|null; bestStreak: number; bestScore: number }

export default function LeaderboardsPage(){
  const [tab,setTab]=useState<Tab>('streak');
  const [data,setData]=useState<any[]>([]);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState<string|null>(null);

  const fetchData = async(t:Tab)=>{
    try{ setLoading(true); setError(null); const r=await fetch(`/api/leaderboards?type=${t}`); const j=await r.json(); if(!r.ok||!j.ok) throw new Error(j.error||'fail'); setData(j.data.entries||[]);}catch(e:any){ setError(e.message||'Error'); } finally { setLoading(false); }};
  useEffect(()=>{ fetchData(tab); },[tab]);

  return (
    <div className="min-h-screen relative">
      <div className="fixed inset-0 pointer-events-none bg-gradient-to-b from-black/70 via-black/60 to-black/80 -z-10" />
      <div className="container mx-auto px-4 py-10 space-y-8">
        <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
          <div>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-wide bg-gradient-to-r from-emerald-200 via-teal-300 to-cyan-400 bg-clip-text text-transparent drop-shadow-[0_0_18px_rgba(0,255,200,0.25)] leading-tight">High Score Leaderboards</h1>
            <p className="text-teal-200/80 mt-3 max-w-xl text-sm md:text-base font-medium">Top 10 players per category. One entry per player. Times are best (lower is better). Streak = consecutive days played.</p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <Link href="/leaderboard" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm bg-gradient-to-br from-amber-500 via-yellow-500 to-amber-600 text-black shadow shadow-black/40 hover:brightness-110 transition">⬅ Back</Link>
          </div>
        </header>
        <nav className="flex flex-wrap gap-2">
          {(['streak','connections','tictactoe','impostor'] as Tab[]).map(t=>{
            const active = tab===t;
            return <button key={t} onClick={()=>setTab(t)} className={`px-4 py-2 rounded-lg font-semibold text-xs tracking-wide border transition ${active? 'bg-emerald-500/30 text-emerald-100 border-emerald-400/60':'bg-black/40 text-emerald-100/60 border-emerald-400/30 hover:text-emerald-100'}`}>{t.toUpperCase()}</button>
          })}
        </nav>
        <section className="rounded-xl border border-emerald-700/40 bg-[#0b1f24]/70 backdrop-blur-sm shadow shadow-black/40 p-4">
          {loading && <div className="text-emerald-300/70 text-sm">Loading…</div>}
          {error && <div className="text-red-400 text-sm">{error}</div>}
          {!loading && !error && (
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-emerald-300/70 bg-emerald-900/20">
                  <th className="px-3 py-2 font-bold">Rank</th>
                  <th className="px-3 py-2 font-bold">Player</th>
                  {tab==='streak' && <th className="px-3 py-2 font-bold">Streak</th>}
                  {tab!=='streak' && tab!=='impostor' && <th className="px-3 py-2 font-bold">Best Time (s)</th>}
                  {tab==='impostor' && <><th className="px-3 py-2 font-bold">Best Streak</th><th className="px-3 py-2 font-bold">Best Score</th></>}
                </tr>
              </thead>
              <tbody>
                {data.length===0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-emerald-300/50">No entries.</td></tr>}
                {data.map((e:any,i:number)=>{
                  return (
                    <tr key={e.userId} className="border-t border-emerald-700/30 hover:bg-emerald-800/10">
                      <td className="px-3 py-2 font-black text-emerald-200">#{i+1}</td>
                      <td className="px-3 py-2 font-bold text-emerald-100">{(e.username||'player').toUpperCase()}</td>
                      {tab==='streak' && <td className="px-3 py-2 font-semibold text-teal-300">{e.streak}</td>}
                      {tab!=='streak' && tab!=='impostor' && <td className="px-3 py-2 font-semibold text-teal-300">{(e.timeMs/1000).toFixed(2)}</td>}
                      {tab==='impostor' && <><td className="px-3 py-2 font-semibold text-teal-300">{e.bestStreak}</td><td className="px-3 py-2 font-semibold text-teal-300">{e.bestScore}</td></>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
        <p className="text-[10px] text-emerald-300/50">Updates when you open the page. Data based on synced progress (requires login).</p>
      </div>
    </div>
  );
}
