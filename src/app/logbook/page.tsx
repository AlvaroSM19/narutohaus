"use client";
import React, { useEffect, useState, useMemo } from 'react';
import { useAuth } from '@/lib/useAuth';
import { getProgress, type UserProgress, updateUserProfile, getUserProfile, fetchServerProgress, pushProgressMerge, saveProgress } from '@/lib/progress';
import Link from 'next/link';
import { getAllCharacters } from '@/lib/anime-data';

const DAYS_TO_SHOW = 60;

function buildCalendar(progress: UserProgress | null) {
  // Must use SAME key format as ensureDaily(): local YYYY-MM-DD via toLocaleDateString('en-CA')
  const days: { date: string; played: boolean }[] = [];
  const played = new Set(progress?.calendar || []);
  for (let i = DAYS_TO_SHOW - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toLocaleDateString('en-CA');
    days.push({ date: key, played: played.has(key) });
  }
  return days;
}

function mergeProgress(server: UserProgress, local: UserProgress | null): UserProgress {
  if (!local) return server;
  const calendarSet = new Set([...(server.calendar||[]), ...(local.calendar||[])]);
  const gamesPlayedById = { ...(server.stats?.gamesPlayedById||{}) } as Record<string, number>;
  for (const k of Object.keys(local.stats?.gamesPlayedById||{})) {
    gamesPlayedById[k] = Math.max(gamesPlayedById[k]||0, local.stats.gamesPlayedById[k]);
  }
  const gamesPlayedTotal = Math.max(server.stats.gamesPlayedTotal, local.stats.gamesPlayedTotal);
  return {
    ...server,
    calendar: Array.from(calendarSet).sort(),
    stats: { gamesPlayedTotal, gamesPlayedById },
    highScores: { ...server.highScores, ...local.highScores },
    stickers: Array.from(new Set([...(server.stickers||[]), ...(local.stickers||[])])),
  // Cards are authoritative on the server (DB). Do NOT union with local to avoid stale/false unlocks.
  cards: (server.cards && server.cards.length > 0) ? server.cards : (local.cards||[]),
  };
}

interface StickerDef { title:string; description:string }
interface CardDef { title:string; subtitle?:string; description:string; imageUrl:string; rarity:string }

export default function LogbookPage() {
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [streak, setStreak] = useState(0);
  const [username, setUsername] = useState('');
  const [avatarId, setAvatarId] = useState<string | undefined>();
  const [query, setQuery] = useState('');
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [stickerDefs, setStickerDefs] = useState<Record<string,StickerDef>>({});
  const [cardDefs, setCardDefs] = useState<Record<string,CardDef>>({});
  const auth = useAuth();

  useEffect(() => {
    const p = getProgress();
    setProgress(p);
    const profile = getUserProfile();
    if (profile) {
      if (profile.username) setUsername(profile.username);
      if (profile.avatarId) setAvatarId(profile.avatarId);
    }
  }, []);

  // Fetch meta (defs + streak) independent of auth to show base UI
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/logbook/meta',{ cache:'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data.stickers) setStickerDefs(data.stickers);
          if (data.cards) setCardDefs(data.cards);
          if (typeof data.streak === 'number') setStreak(data.streak);
          // Only adopt progress if we don't already have local; avoid overwriting fresh local session
          if (data.progress && !progress) setProgress(data.progress);
        }
      } catch {}
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync server progress when authenticated
  useEffect(() => {
    (async () => {
      if (!auth.user) return;
      const server = await fetchServerProgress();
      if (!server && progress) {
        // first time server blank: push local
        const merged = await pushProgressMerge(progress);
        if (merged) { setProgress(merged); try { saveProgress(merged); } catch {} }
      } else if (server) {
        const local = getProgress();
        const merged = mergeProgress(server, local);
        setProgress(merged);
        try { saveProgress(merged); } catch {}
        if (auth.user?.username) setUsername(auth.user.username);
        if (merged.user?.avatarId) setAvatarId(merged.user.avatarId);
      }
      // refetch streak & defs after auth sync
      try {
        const res = await fetch('/api/logbook/meta',{ cache:'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (typeof data.streak === 'number') setStreak(data.streak);
          if (data.progress) {
            // Merge again; meta progress might lag behind local recent game
            const local = getProgress();
            const merged = mergeProgress(data.progress, local);
            setProgress(merged);
            try { saveProgress(merged); } catch {}
          }
        }
      } catch {}
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.user?.id]);

  const calendar = buildCalendar(progress);
  const tap = progress?.highScores.tapone;
  const stickers = progress?.stickers || [];
  const stickerList = Object.entries(stickerDefs);
  const cards = progress?.cards || [];
  const meta = progress?.meta || {} as any;
  const cardList = Object.entries(cardDefs);
  // Map rarity to visual style classes (frame/inner/layers/glow) matching the preview tiles
  const rarityStyles: Record<string,{frame:string;inner:string;layers:React.ReactNode; ring:string; halo:string; divider:string; awardedColor:string}> = useMemo(() => ({
    gold: {
      frame: 'bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600',
      inner: 'bg-[#0b0b0d]/95',
      layers: (<>
        <div className="absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,200,0.6),transparent_65%)]" />
        <div className="absolute inset-0 mix-blend-overlay opacity-30 bg-[conic-gradient(from_0deg,rgba(255,230,120,0.55),rgba(255,180,0,0.3),rgba(255,230,120,0.55))] animate-spin-slower" />
        <div className="absolute inset-0 holo-sheen-gold" />
      </>),
      ring: 'ring-amber-200/40', halo: 'from-yellow-200 via-amber-400 to-orange-500', divider: 'via-amber-300/50', awardedColor: 'text-amber-300/70'
    },
    silver: {
      frame: 'bg-gradient-to-br from-zinc-200 via-slate-100 to-zinc-400',
      inner: 'bg-[#0d1013]/95',
      layers: (<>
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_70%_70%,rgba(255,255,255,0.6),transparent_70%)]" />
        <div className="absolute inset-0 mix-blend-screen opacity-40 bg-[conic-gradient(from_0deg,rgba(255,255,255,0.05),rgba(200,200,220,0.5),rgba(255,255,255,0.05))] animate-spin-slowest" />
        <div className="absolute inset-0 holo-sheen-silver" />
      </>),
      ring: 'ring-white/30', halo: 'from-white/30 via-white/10 to-white/30', divider: 'via-zinc-200/50', awardedColor: 'text-slate-300/70'
    },
    rainbow: {
      frame: 'bg-gradient-to-br from-pink-400 via-cyan-400 to-violet-500',
      inner: 'bg-[#05060b]/95',
      layers: (<>
        <div className="absolute inset-0 mix-blend-overlay opacity-40 bg-[conic-gradient(from_0deg,#ffb3ec,#7dd3fc,#c4b5fd,#f9a8d4,#fde68a,#ffb3ec)] animate-spin-slower" />
        <div className="absolute inset-0 opacity-25 rainbow-noise" />
        <div className="absolute inset-0 holo-flow" />
      </>),
      ring: 'ring-pink-200/30', halo: 'from-pink-300 via-cyan-300 to-violet-400', divider: 'via-pink-200/50', awardedColor: 'text-pink-200/70'
    },
    cosmic: {
      frame: 'bg-gradient-to-br from-indigo-500 via-fuchsia-600 to-cyan-500',
      inner: 'bg-gradient-to-b from-[#0a0d21] via-[#120a24] to-[#02060f]',
      layers: (<>
        <div className="absolute inset-0 starfield" />
        <div className="absolute inset-0 opacity-35 mix-blend-screen bg-[radial-gradient(circle_at_50%_60%,rgba(120,120,255,0.4),transparent_70%)]" />
        <div className="absolute inset-0 aurora" />
      </>),
      ring: 'ring-indigo-200/30', halo: 'from-fuchsia-400 via-indigo-400 to-cyan-400', divider: 'via-indigo-200/50', awardedColor: 'text-indigo-200/70'
    },
    oceanic: {
      frame: 'bg-gradient-to-br from-teal-300 via-emerald-400 to-cyan-500',
      inner: 'bg-gradient-to-b from-[#021d23] via-[#022f38] to-[#031316]',
      layers: (<>
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_40%_30%,rgba(0,200,255,0.4),transparent_65%)]" />
        <div className="absolute inset-0 water-caustics" />
        <div className="absolute inset-0 holo-sheen-teal" />
      </>),
      ring: 'ring-emerald-200/30', halo: 'from-emerald-300 via-teal-300 to-cyan-400', divider: 'via-emerald-200/50', awardedColor: 'text-emerald-200/70'
    },
    ember: {
      frame: 'bg-gradient-to-br from-orange-500 via-amber-600 to-red-600',
      inner: 'bg-gradient-to-b from-[#1a0b02] via-[#2b0f04] to-[#100401]',
      layers: (<>
        <div className="absolute inset-0 ember-particles" />
        <div className="absolute inset-0 opacity-30 mix-blend-overlay bg-[conic-gradient(from_0deg,rgba(255,150,0,0.4),rgba(255,60,0,0.25),rgba(255,150,0,0.4))] animate-spin-slowest" />
        <div className="absolute inset-0 holo-sheen-ember" />
      </>),
      ring: 'ring-amber-200/30', halo: 'from-orange-300 via-amber-400 to-red-500', divider: 'via-amber-200/50', awardedColor: 'text-amber-200/70'
    },
    neon: {
      frame: 'bg-gradient-to-br from-fuchsia-500 via-violet-600 to-blue-600',
      inner: 'bg-[#05060a]/95',
      layers: (<>
        <div className="absolute inset-0 neon-grid" />
        <div className="absolute inset-0 opacity-40 mix-blend-screen bg-[radial-gradient(circle_at_50%_50%,rgba(255,0,180,0.4),transparent_70%)]" />
        <div className="absolute inset-0 holo-sheen-neon" />
      </>),
      ring: 'ring-fuchsia-300/30', halo: 'from-fuchsia-400 via-violet-500 to-cyan-500', divider: 'via-pink-300/50', awardedColor: 'text-pink-300/70'
    },
    prism: {
      frame: 'bg-gradient-to-br from-amber-300 via-white to-amber-400',
      inner: 'bg-gradient-to-b from-[#0c0c0e] via-[#141418] to-[#050506]',
      layers: (<>
        <div className="absolute inset-0 prism-fragments" />
        <div className="absolute inset-0 opacity-30 mix-blend-color-dodge bg-[conic-gradient(from_0deg,rgba(255,180,0,0.5),rgba(150,220,255,0.4),rgba(255,150,220,0.5),rgba(255,180,0,0.5))] animate-spin-slower" />
        <div className="absolute inset-0 holo-sheen-prism" />
      </>),
      ring: 'ring-amber-200/30', halo: 'from-amber-300 via-white/40 to-amber-300', divider: 'via-amber-200/50', awardedColor: 'text-amber-200/70'
    },
  }), []);
  const characters = getAllCharacters();
  const filteredCharacters = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return characters.slice(0, 60);
    return characters.filter(c => c.name.toLowerCase().includes(q)).slice(0, 100);
  }, [query]);
  const currentAvatar = useMemo(() => characters.find(c => c.id === avatarId), [avatarId]);
  const handleSaveName = async () => {};
  const handleSelectAvatar = async (id: string) => {
    setAvatarId(id);
    if (auth.user) { try { await (auth as any).updateProfile({ avatarId: id }); } catch {} }
    updateUserProfile({ avatarId: id });
    setShowAvatarPicker(false);
  };

  return (
    <div className="min-h-screen relative">
      <div className="fixed inset-0 pointer-events-none bg-gradient-to-b from-black/70 via-black/60 to-black/80 -z-10" />
      <div className="container mx-auto px-4 py-10 space-y-12">
  <header className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-8">
          <div className="flex items-start gap-6">
            <div className="relative group">
              <div className="w-28 h-28 rounded-2xl overflow-hidden ring-2 ring-amber-400/50 bg-slate-800 flex items-center justify-center cursor-pointer" onClick={() => setShowAvatarPicker(true)} title="Change avatar">
                {currentAvatar ? (
                  <img src={currentAvatar.imageUrl} alt={currentAvatar.name} className="object-cover w-full h-full" />
                ) : (
                  <span className="text-xs text-amber-300/70 font-semibold">Select Avatar</span>
                )}
              </div>
              <button onClick={() => setShowAvatarPicker(true)} className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-amber-500 text-black text-[10px] font-bold shadow">EDIT</button>
            </div>
            <div>
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-3">
                  <h1 className="text-5xl sm:text-6xl font-extrabold tracking-wide bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 bg-clip-text text-transparent drop-shadow-[0_0_18px_rgba(255,200,90,0.25)] leading-none select-none">
                    {(auth.user?.username || username || 'TU NOMBRE').toUpperCase()}
                  </h1>
                </div>
              </div>
              {/* Removed extra user info line per request */}
            </div>
          </div>
          <div className="flex gap-4 self-start">
            <Link href="/" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm bg-gradient-to-br from-amber-500 via-yellow-500 to-amber-600 text-black shadow shadow-black/40 hover:brightness-110 transition">⛵ Back to Games</Link>
            {!auth.user && <Link href="/auth" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm bg-gradient-to-br from-slate-600 via-slate-700 to-slate-800 text-amber-200 shadow shadow-black/40 hover:brightness-110 transition">Sign In</Link>}
            {auth.user && <Link href="/auth" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm bg-gradient-to-br from-emerald-500 via-emerald-600 to-emerald-700 text-black shadow shadow-black/40 hover:brightness-110 transition">Account</Link>}
          </div>
        </header>
        {!auth.user && (
          <div className="bg-gradient-to-r from-amber-900/60 to-yellow-900/40 border border-amber-600/40 shadow-inner shadow-amber-900/30 rounded-xl p-4 text-[12px] text-amber-200/90 font-medium">
            <span className="font-bold text-amber-300">Heads up:</span> You are browsing in local mode. Create an account to sync across devices (coming soon).
          </div>
        )}

  <section className="grid md:grid-cols-5 gap-4">
          <div className="op-card bg-[#101b24]/70 border border-amber-700/40 rounded-2xl p-5 backdrop-blur-sm shadow shadow-black/40 col-span-2 md:col-span-1">
            <div className="text-[10px] uppercase tracking-wide text-amber-400 font-bold mb-1">Daily Streak</div>
            <div className="text-3xl font-black text-amber-200">{streak}</div>
          </div>
          <div className="op-card bg-[#101b24]/70 border border-amber-700/40 rounded-2xl p-5 backdrop-blur-sm shadow shadow-black/40">
            <div className="text-[10px] uppercase tracking-wide text-amber-400 font-bold mb-1">Tap One (Best Rank)</div>
            <div className="text-xl font-extrabold text-amber-100">{tap ? `#${tap.bestRank}` : '—'}</div>
            {tap && <div className="text-[11px] text-emerald-300 font-black mt-1">Score {tap.bestScore} · ₿{tap.bountyValue.toLocaleString()}</div>}
          </div>
          <div className="op-card bg-[#101b24]/70 border border-amber-700/40 rounded-2xl p-5 backdrop-blur-sm shadow shadow-black/40">
            <div className="text-[10px] uppercase tracking-wide text-amber-400 font-bold mb-1">Higher Lower (Best Streak)</div>
            <div className="text-2xl font-black text-amber-100">{progress?.highScores.higherlower?.bestStreak ?? '—'}</div>
          </div>
          <div className="op-card bg-[#101b24]/70 border border-amber-700/40 rounded-2xl p-5 backdrop-blur-sm shadow shadow-black/40">
            <div className="text-[10px] uppercase tracking-wide text-amber-400 font-bold mb-1">Connections (Best Time)</div>
            <div className="text-xl font-black text-amber-100">{progress?.highScores.connections ? (Math.round(progress.highScores.connections.bestTimeMs/100)/10)+'s' : '—'}</div>
          </div>
          <div className="op-card bg-[#101b24]/70 border border-amber-700/40 rounded-2xl p-5 backdrop-blur-sm shadow shadow-black/40">
            <div className="text-[10px] uppercase tracking-wide text-amber-400 font-bold mb-1">Tic Tac Toe (Best Time)</div>
            <div className="text-xl font-black text-amber-100">{progress?.highScores.tictactoe ? (Math.round(progress.highScores.tictactoe.bestTimeMs/100)/10)+'s' : '—'}</div>
          </div>
          <div className="op-card bg-[#101b24]/70 border border-amber-700/40 rounded-2xl p-5 backdrop-blur-sm shadow shadow-black/40">
            <div className="text-[10px] uppercase tracking-wide text-amber-400 font-bold mb-1">Impostor (Best Streak)</div>
            <div className="text-2xl font-black text-amber-100">{progress?.highScores.impostor?.bestStreak ?? '—'}</div>
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-extrabold mb-4 bg-gradient-to-r from-amber-300 to-yellow-500 bg-clip-text text-transparent">GAMES OVERVIEW</h2>
          {(() => { const ids=['tapone','higherlower','connections','tictactoe','impostor','crewquiz','grid','onepiecedle','wordle'];
            const total = ids.reduce((a,id)=> a + (progress?.stats.gamesPlayedById[id]||0),0); return (
            <div className="op-card bg-gradient-to-br from-emerald-600/30 via-emerald-700/30 to-teal-700/30 border border-emerald-400/40 rounded-2xl p-5 backdrop-blur-sm shadow-lg shadow-emerald-900/40 flex flex-col mb-4">
              <div className="text-xs uppercase tracking-wide font-black text-emerald-300 mb-1">TOTAL (9 GAMES)</div>
              <div className="text-3xl font-black text-emerald-100">{total}</div>
              <div className="text-[10px] text-emerald-200/70 font-semibold mt-1">Sum of all games played</div>
            </div> ); })()}
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {[
              { id:'tapone', label:'Tap One' },
              { id:'higherlower', label:'Higher Lower' },
              { id:'connections', label:'Connections' },
              { id:'tictactoe', label:'Tic Tac Toe' },
              { id:'impostor', label:'Impostor' },
              { id:'crewquiz', label:'Crew Quiz' },
              { id:'grid', label:'Memory Grid' },
              { id:'onepiecedle', label:'OnePiecedle' },
              { id:'wordle', label:'Wordle' },
            ].map(g => {
              const count = progress?.stats.gamesPlayedById[g.id] || 0;
              return (
                <div key={g.id} className="op-card bg-[#101b24]/70 border border-amber-700/40 rounded-2xl p-5 backdrop-blur-sm shadow shadow-black/40 flex flex-col">
                  <div className="text-xs uppercase tracking-wide text-amber-400 font-bold mb-1">{g.label}</div>
                  <div className="text-2xl font-black text-amber-200">{count}</div>
                  <div className="text-[10px] text-amber-300/60 font-semibold mt-1">Games Played</div>
                </div>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-extrabold mb-4 bg-gradient-to-r from-amber-300 to-yellow-500 bg-clip-text text-transparent">Daily Sailing Chart</h2>
          <div className="grid grid-cols-12 gap-1 md:gap-1.5 max-w-4xl">
            {calendar.map(d => {
              const dateObj = new Date(d.date);
              const dayStr = String(dateObj.getDate()).padStart(2,'0');
              const monthStr = dateObj.toLocaleDateString(undefined,{ month: 'short'}).toUpperCase();
              return (
                <div key={d.date} title={d.date} className={`relative flex flex-col items-center justify-center rounded-md md:rounded-lg border text-[8px] md:text-[10px] font-black leading-tight aspect-square select-none ${d.played ? 'bg-emerald-500/70 border-emerald-300/60 text-emerald-950' : 'bg-slate-800/60 border-slate-600/50 text-slate-400'}`}> 
                  <span>{dayStr}</span>
                  <span className="text-[7px] md:text-[9px] tracking-wide">{monthStr}</span>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-amber-300/60 mt-2">Last {DAYS_TO_SHOW} days. Green = at least one game played.</p>
        </section>

        <section>
          <h2 className="text-2xl font-extrabold mb-6 bg-gradient-to-r from-amber-300 to-yellow-500 bg-clip-text text-transparent">Card Collection</h2>
          {/* Design Variants Preview */}
          <div className="mb-10">
            <h3 className="text-lg font-bold text-amber-300 mb-4 tracking-wide">Design Variants (Preview)</h3>
            <p className="text-[12px] text-amber-200/70 mb-4">Choose a frame / effect style you like. These are previews; current cards still use the existing style.</p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {/* Reusable Preview Card Component Inline */}
              {[
                {
                  id: 'gold', label: 'GOLD', frame: 'bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600', inner: 'bg-[#0b0b0d]/95', layers: (
                    <>
                      <div className="absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,200,0.6),transparent_65%)]" />
                      <div className="absolute inset-0 mix-blend-overlay opacity-30 bg-[conic-gradient(from_0deg,rgba(255,230,120,0.55),rgba(255,180,0,0.3),rgba(255,230,120,0.55))] animate-spin-slower" />
                      <div className="absolute inset-0 holo-sheen-gold" />
                    </>
                  )
                },
                {
                  id: 'silver', label: 'SILVER', frame: 'bg-gradient-to-br from-zinc-200 via-slate-100 to-zinc-400', inner: 'bg-[#0d1013]/95', layers: (
                    <>
                      <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_70%_70%,rgba(255,255,255,0.6),transparent_70%)]" />
                      <div className="absolute inset-0 mix-blend-screen opacity-40 bg-[conic-gradient(from_0deg,rgba(255,255,255,0.05),rgba(200,200,220,0.5),rgba(255,255,255,0.05))] animate-spin-slowest" />
                      <div className="absolute inset-0 holo-sheen-silver" />
                    </>
                  )
                },
                {
                  id: 'rainbow', label: 'RAINBOW HOLO', frame: 'bg-gradient-to-br from-pink-400 via-cyan-400 to-violet-500', inner: 'bg-[#05060b]/95', layers: (
                    <>
                      <div className="absolute inset-0 mix-blend-overlay opacity-40 bg-[conic-gradient(from_0deg,#ffb3ec,#7dd3fc,#c4b5fd,#f9a8d4,#fde68a,#ffb3ec)] animate-spin-slower" />
                      <div className="absolute inset-0 opacity-25 rainbow-noise" />
                      <div className="absolute inset-0 holo-flow" />
                    </>
                  )
                },
                {
                  id: 'cosmic', label: 'COSMIC', frame: 'bg-gradient-to-br from-indigo-500 via-fuchsia-600 to-cyan-500', inner: 'bg-gradient-to-b from-[#0a0d21] via-[#120a24] to-[#02060f]', layers: (
                    <>
                      <div className="absolute inset-0 starfield" />
                      <div className="absolute inset-0 opacity-35 mix-blend-screen bg-[radial-gradient(circle_at_50%_60%,rgba(120,120,255,0.4),transparent_70%)]" />
                      <div className="absolute inset-0 aurora" />
                    </>
                  )
                },
                {
                  id: 'ocean', label: 'OCEANIC', frame: 'bg-gradient-to-br from-teal-300 via-emerald-400 to-cyan-500', inner: 'bg-gradient-to-b from-[#021d23] via-[#022f38] to-[#031316]', layers: (
                    <>
                      <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_40%_30%,rgba(0,200,255,0.4),transparent_65%)]" />
                      <div className="absolute inset-0 water-caustics" />
                      <div className="absolute inset-0 holo-sheen-teal" />
                    </>
                  )
                },
                {
                  id: 'ember', label: 'EMBER', frame: 'bg-gradient-to-br from-orange-500 via-amber-600 to-red-600', inner: 'bg-gradient-to-b from-[#1a0b02] via-[#2b0f04] to-[#100401]', layers: (
                    <>
                      <div className="absolute inset-0 ember-particles" />
                      <div className="absolute inset-0 opacity-30 mix-blend-overlay bg-[conic-gradient(from_0deg,rgba(255,150,0,0.4),rgba(255,60,0,0.25),rgba(255,150,0,0.4))] animate-spin-slowest" />
                      <div className="absolute inset-0 holo-sheen-ember" />
                    </>
                  )
                },
                {
                  id: 'neon', label: 'NEON GRID', frame: 'bg-gradient-to-br from-fuchsia-500 via-violet-600 to-blue-600', inner: 'bg-[#05060a]/95', layers: (
                    <>
                      <div className="absolute inset-0 neon-grid" />
                      <div className="absolute inset-0 opacity-40 mix-blend-screen bg-[radial-gradient(circle_at_50%_50%,rgba(255,0,180,0.4),transparent_70%)]" />
                      <div className="absolute inset-0 holo-sheen-neon" />
                    </>
                  )
                },
                {
                  id: 'prism', label: 'PRISM', frame: 'bg-gradient-to-br from-amber-300 via-white to-amber-400', inner: 'bg-gradient-to-b from-[#0c0c0e] via-[#141418] to-[#050506]', layers: (
                    <>
                      <div className="absolute inset-0 prism-fragments" />
                      <div className="absolute inset-0 opacity-30 mix-blend-color-dodge bg-[conic-gradient(from_0deg,rgba(255,180,0,0.5),rgba(150,220,255,0.4),rgba(255,150,220,0.5),rgba(255,180,0,0.5))] animate-spin-slower" />
                      <div className="absolute inset-0 holo-sheen-prism" />
                    </>
                  )
                },
              ].map(v => (
                <div key={v.id} className="relative group">
                  <div className={`relative w-full aspect-[63/88] rounded-xl p-[2px] ${v.frame} shadow-lg shadow-black/50`}>
                    <div className={`relative h-full w-full rounded-[12px] overflow-hidden flex flex-col ${v.inner} border border-white/5`}>
                      {v.layers}
                      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-3 text-center">
                        <div className="text-[10px] font-bold tracking-widest text-amber-200/70 mb-1">RARITY</div>
                        <div className="text-base font-black tracking-wide text-amber-50">{v.label}</div>
                        <div className="h-px w-10 my-2 bg-gradient-to-r from-transparent via-amber-300/60 to-transparent" />
                        <p className="text-[10px] leading-snug text-amber-200/70">Sample description line for style preview.</p>
                      </div>
                      <div className="absolute inset-0 pointer-events-none rounded-[12px] ring-1 ring-white/10" />
                    </div>
                  </div>
                  <div className="absolute -inset-[2px] rounded-xl opacity-0 group-hover:opacity-60 blur-md transition duration-500 bg-gradient-to-br from-white/5 via-white/0 to-white/5" />
                </div>
              ))}
            </div>
          </div>
          {(() => {
            const owned = new Set(cards);
            const unlockedPairs = cardList.filter(([id]) => owned.has(id));
            const lockedPairs = cardList.filter(([id]) => !owned.has(id));
            return (
              <>
                <h3 className="text-2xl font-extrabold mt-6 mb-4 bg-gradient-to-r from-amber-300 to-yellow-500 bg-clip-text text-transparent">Unlocked Cards</h3>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {unlockedPairs.map(([id, def]) => {
                    const style = rarityStyles[def.rarity] || rarityStyles.gold;
                    return (
                      <div key={id} className="relative group perspective">
                        <div className={`relative w-full aspect-[63/88] mx-auto rounded-xl p-[2px] transition-transform duration-500 group-hover:rotate-[1.5deg] group-hover:scale-[1.015] ${style.frame}`}>
                          <div className={`relative h-full w-full rounded-[12px] overflow-hidden flex flex-col ${style.inner} shadow-xl`}>
                            {style.layers}
                            <div className="relative flex-1 flex flex-col">
                              <div className="relative mx-3 mt-3 rounded-lg overflow-hidden border border-white/10 ring-1 ring-white/10 bg-black/10 aspect-[16/11] flex items-center justify-center shadow-inner">
                                <img src={def.imageUrl} alt={def.title} className="object-cover w-full h-full p-1 rounded-md" />
                                <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_55%,rgba(255,255,255,0.18),transparent_68%)]" />
                              </div>
                              <div className="mt-4 mx-4 mb-3 flex flex-col gap-3">
                                <div>
                                  <div className="text-[15px] font-extrabold tracking-wider text-amber-100 leading-snug drop-shadow">{def.title}</div>
                                  {def.subtitle && <div className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-200/85">{def.subtitle}</div>}
                                </div>
                                <p className="text-[12px] leading-relaxed text-amber-100/85 font-medium tracking-wide">{def.description}</p>
                                <div className={`mt-1 text-[10px] tracking-wide font-semibold ${style.awardedColor}`}>
                                  Awarded: {(() => { const d = meta[`cardAwardedAt:${id}`]; return d ? new Date(d).toLocaleDateString(undefined,{ year:'numeric', month:'short', day:'numeric'}) : '—'; })()}
                                </div>
                              </div>
                            </div>
                            <div className={`pointer-events-none absolute inset-0 rounded-[12px] ring-1 ${style.ring}`} />
                          </div>
                        </div>
                        <div className={`absolute -inset-[2px] rounded-xl blur-md opacity-30 bg-gradient-to-br ${style.halo} group-hover:opacity-45 transition`} />
                      </div>
                    );
                  })}
                </div>
                <h3 className="text-2xl font-extrabold mt-10 mb-4 bg-gradient-to-r from-amber-300 to-yellow-500 bg-clip-text text-transparent">Locked Cards</h3>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {lockedPairs.map(([id, def]) => {
                    const style = rarityStyles[def.rarity] || rarityStyles.gold;
                    return (
                      <div key={id} className="relative group perspective">
                        <div className={`relative w-full aspect-[63/88] mx-auto rounded-xl p-[2px] ${'bg-gradient-to-br from-slate-600 via-slate-700 to-slate-800'}`}>
                          <div className={`relative h-full w-full rounded-[12px] overflow-hidden flex flex-col bg-slate-900/85 shadow-xl`}>
                            <div className="px-3 pt-2 flex items-center justify-between">
                              <div className={`text-[10px] font-black tracking-wide text-slate-500`}>{def.rarity.toUpperCase()}</div>
                              <div className={`text-[11px] font-bold text-slate-600`}>—</div>
                            </div>
                            {/* Square image area for locked cards */}
                            <div className="relative mx-3 mt-3 rounded-lg overflow-hidden border border-white/5 ring-1 ring-white/10 bg-black/20 aspect-square flex items-center justify-center">
                              <img src={def.imageUrl} alt={def.title} className="object-contain w-full h-full p-2 grayscale opacity-60" />
                            </div>
                            <div className="px-3 pb-3 space-y-1 mt-3">
                              <div className={`text-base font-black tracking-wide leading-snug text-slate-400`}>{def.title}</div>
                              {def.subtitle && <div className={`text-[11px] font-semibold text-slate-500`}>{def.subtitle}</div>}
                              <p className={`text-[11px] leading-snug text-slate-500/70`}>{def.description}</p>
                              <div className="text-[8px] font-bold uppercase tracking-wide text-slate-500/80 pt-1">Locked</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            );
          })()}
          <style jsx>{`
            .animate-spin-slower{animation:spin 28s linear infinite}
            @keyframes spin{to{transform:rotate(360deg)}}
            .holo-shift{background:linear-gradient(125deg,rgba(255,255,255,0.0) 0%,rgba(255,255,255,0.35) 45%,rgba(255,255,255,0.0) 55%,rgba(255,255,255,0.15) 70%,rgba(255,255,255,0.0) 90%);background-size:240% 240%;animation:holoMove 10s ease-in-out infinite}
            @keyframes holoMove{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
            .animate-spin-slowest{animation:spin 50s linear infinite}
            /* Holographic specialized effects */
            .holo-sheen-gold{background:linear-gradient(120deg,rgba(255,255,255,0) 0%,rgba(255,255,200,0.35) 48%,rgba(255,255,255,0) 52%,rgba(255,220,120,0.15) 70%);mix-blend:overlay;animation:holoSheen 8s ease-in-out infinite;background-size:250% 250%;}
            .holo-sheen-silver{background:linear-gradient(115deg,rgba(255,255,255,0) 0%,rgba(255,255,255,0.5) 45%,rgba(255,255,255,0) 55%,rgba(255,255,255,0.2) 75%);mix-blend:overlay;animation:holoSheen 9s ease-in-out infinite;background-size:260% 260%;}
            .holo-sheen-teal{background:linear-gradient(125deg,rgba(255,255,255,0) 0%,rgba(180,255,255,0.4) 50%,rgba(255,255,255,0) 54%,rgba(120,255,230,0.2) 70%);mix-blend:overlay;animation:holoSheen 12s ease-in-out infinite;background-size:260% 260%;}
            .holo-sheen-ember{background:linear-gradient(125deg,rgba(255,255,255,0) 0%,rgba(255,210,150,0.35) 50%,rgba(255,255,255,0) 54%,rgba(255,120,0,0.18) 70%);mix-blend:overlay;animation:holoSheen 11s ease-in-out infinite;background-size:260% 260%;}
            .holo-sheen-neon{background:linear-gradient(130deg,rgba(255,255,255,0) 0%,rgba(255,0,180,0.35) 46%,rgba(255,255,255,0) 53%,rgba(0,180,255,0.3) 70%);mix-blend:overlay;animation:holoSheen 10s ease-in-out infinite;background-size:250% 250%;}
            .holo-sheen-prism{background:linear-gradient(130deg,rgba(255,255,255,0) 0%,rgba(255,255,255,0.45) 48%,rgba(255,255,255,0) 52%,rgba(255,240,200,0.25) 70%);mix-blend:overlay;animation:holoSheen 9s ease-in-out infinite;background-size:270% 270%;}
            @keyframes holoSheen{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
            .rainbow-noise{background:repeating-linear-gradient(45deg,rgba(255,255,255,0.05)0 2px,rgba(0,0,0,0)2px 4px),linear-gradient(90deg,#ffafbd,#ffc3a0,#2193b0,#6dd5ed,#cc2b5e,#753a88);background-size:200% 200%;mix-blend:overlay;animation:rainbowNoise 14s linear infinite}
            @keyframes rainbowNoise{0%{background-position:0% 50%}100%{background-position:200% 50%}}
            .holo-flow{background:linear-gradient(60deg,rgba(255,255,255,0.15),rgba(255,255,255,0) 60%);mix-blend:overlay;animation:holoFlow 5s ease-in-out infinite;}
            @keyframes holoFlow{0%,100%{transform:translateX(-30%)}50%{transform:translateX(30%)}}
            .starfield{background:radial-gradient(circle at 30% 40%,rgba(255,255,255,0.4)0 1px,transparent 2px),radial-gradient(circle at 70% 60%,rgba(255,255,255,0.4)0 1px,transparent 2px),radial-gradient(circle at 50% 80%,rgba(255,255,255,0.3)0 1px,transparent 2px);background-size:250px 250px,300px 300px,400px 400px;animation:starDrift 50s linear infinite;opacity:.35}
            @keyframes starDrift{to{background-position:250px 250px, -300px -300px,400px -400px}}
            .aurora{background:radial-gradient(circle at 20% 30%,rgba(140,80,255,0.25),transparent 60%),radial-gradient(circle at 80% 60%,rgba(0,200,255,0.25),transparent 60%);mix-blend:screen;animation:aurora 16s ease-in-out infinite}
            @keyframes aurora{0%,100%{filter:hue-rotate(0deg)}50%{filter:hue-rotate(120deg)}}
            .water-caustics{background:url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" preserveAspectRatio="none"><filter id="f"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="200" height="200" filter="url(%23f)" opacity="0.35" fill="white"/></svg>');background-size:200% 200%;mix-blend:overlay;animation:water 12s linear infinite}
            @keyframes water{0%{background-position:0% 0%}100%{background-position:200% 200%}}
            .ember-particles{background:radial-gradient(circle at 20% 80%,rgba(255,120,0,0.4)0 3px,transparent 4px),radial-gradient(circle at 60% 30%,rgba(255,60,0,0.5)0 2px,transparent 3px),radial-gradient(circle at 80% 60%,rgba(255,200,0,0.4)0 2px,transparent 3px);background-size:180px 180px,220px 220px,260px 260px;animation:embers 25s linear infinite}
            @keyframes embers{to{background-position:180px -180px,-220px 220px,260px -260px}}
            .neon-grid{background-image:linear-gradient(rgba(255,0,200,0.15) 1px,transparent 1px),linear-gradient(90deg,rgba(0,180,255,0.15) 1px,transparent 1px);background-size:40px 40px;animation:neon 8s linear infinite;mix-blend:overlay}
            @keyframes neon{0%{filter:hue-rotate(0deg)}100%{filter:hue-rotate(360deg)}}
            .prism-fragments{background:repeating-conic-gradient(from 0deg,rgba(255,255,255,0.07)0deg 10deg,rgba(0,0,0,0)10deg 20deg);mix-blend:overlay;animation:prism 30s linear infinite;opacity:.45}
            @keyframes prism{to{transform:rotate(360deg)}}
          `}</style>
        </section>

        <section className="text-[11px] text-amber-300/50 max-w-2xl">
          <p>All data lives only in your browser LocalStorage unless you sign in (then synced).</p>
        </section>

        {showAvatarPicker && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="bg-slate-900/90 border border-amber-700/40 rounded-2xl p-6 w-full max-w-3xl shadow-2xl flex flex-col max-h-[90vh]">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-extrabold text-amber-200 tracking-wide">Select Avatar</h3>
                <button onClick={() => setShowAvatarPicker(false)} className="px-3 py-1 rounded bg-slate-700 text-amber-200 text-xs font-semibold">Close</button>
              </div>
              <input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Search character..." className="mb-4 w-full px-3 py-2 rounded-lg bg-slate-800 border border-amber-600/40 text-amber-100 text-sm outline-none" />
              <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-3 overflow-y-auto pr-1">
                {filteredCharacters.map((c: any) => (
                  <button key={c.id} onClick={() => handleSelectAvatar(c.id)} className={`group relative rounded-xl overflow-hidden border ${avatarId === c.id ? 'border-emerald-400 ring-2 ring-emerald-300' : 'border-slate-600/50'} bg-slate-800/60 hover:border-amber-400 transition`}>
                    <img src={c.imageUrl} alt={c.name} className="w-full h-20 object-contain mix-blend-normal" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent opacity-70" />
                    <span className="absolute bottom-1 left-1 right-1 text-[9px] font-bold text-amber-200/90 tracking-tight leading-tight line-clamp-2">{c.name}</span>
                  </button>
                ))}
              </div>
              <div className="mt-4 text-[10px] text-amber-300/60 font-medium">Showing {filteredCharacters.length} characters.</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
