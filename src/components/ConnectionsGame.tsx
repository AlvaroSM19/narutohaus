"use client";
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getAllCharacters, type AnimeCharacter } from '../lib/anime-data';
import Link from 'next/link';
import { recordConnectionsSession } from '@/lib/progress';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import Image from 'next/image';
import CategoryBanner from './connections/CategoryBanner';

// ----------------- Types -----------------
type Character = AnimeCharacter;
interface GroupRule { id: string; type: 'village' | 'clan' | 'kekkeiGenkai' | 'chakraNature' | 'rank' | 'organization' | 'powerLevel_gte' | 'powerLevel_lt'; label: string; test: (c: Character) => boolean; candidates: string[]; }
interface PuzzleGroup { ruleId: string; type: GroupRule['type']; title: string; characterIds: string[]; revealed: boolean; solved: boolean; }
interface Puzzle { groups: PuzzleGroup[]; tiles: Character[]; }

// ----------------- Helpers -----------------
const ALL_CHARACTERS: Character[] = getAllCharacters();
const ALL_CHARACTERS_BY_ID: Record<string, Character> = Object.fromEntries(ALL_CHARACTERS.map(c => [c.id, c]));
const formatPower = (v: number) => {
  if (v >= 95) return 'Legendary';
  if (v >= 85) return 'Kage Level';
  if (v >= 70) return 'Elite';
  return String(v);
};

function buildRules(): GroupRule[] { 
  const rules: GroupRule[] = []; 
  const pushRule = (rule: Omit<GroupRule,'candidates'>) => { 
    const candidates = ALL_CHARACTERS.filter(rule.test).map(c=>c.id); 
    if (candidates.length >= 4) rules.push({...rule, candidates}); 
  }; 
  
  // Villages (main hidden villages)
  const villageCounts: Record<string,string[]> = {}; 
  ALL_CHARACTERS.forEach(c=>{ 
    if(!c.village) return; 
    (villageCounts[c.village] ||= []).push(c.id); 
  }); 
  Object.entries(villageCounts).forEach(([village,ids])=>{ 
    if(ids.length>=4) pushRule({id:`village:${village}`, type:'village', label:`Village: ${village}`, test:c=>c.village===village}); 
  }); 
  
  // Clans (major clans)
  const clanCounts: Record<string,string[]> = {}; 
  ALL_CHARACTERS.forEach(c=>{ 
    if(!c.clan) return; 
    (clanCounts[c.clan] ||= []).push(c.id); 
  }); 
  Object.entries(clanCounts).forEach(([clan,ids])=>{ 
    if(ids.length>=4) pushRule({id:`clan:${clan}`, type:'clan', label:`Clan: ${clan}`, test:c=>c.clan===clan}); 
  }); 
  
  // Kekkei Genkai (dōjutsu and special abilities)
  const kekkeiCounts: Record<string,string[]> = {};
  ALL_CHARACTERS.forEach(c=>{
    c.kekkeiGenkai.forEach(kg => {
      (kekkeiCounts[kg] ||= []).push(c.id);
    });
  });
  Object.entries(kekkeiCounts).forEach(([kg,ids])=>{
    if(ids.length>=4) pushRule({id:`kekkeiGenkai:${kg}`, type:'kekkeiGenkai', label:`${kg} users`, test:c=>c.kekkeiGenkai.includes(kg)});
  });
  
  // Chakra Natures
  const natureCounts: Record<string,string[]> = {};
  ALL_CHARACTERS.forEach(c=>{
    c.chakraNatures.forEach(nature => {
      (natureCounts[nature] ||= []).push(c.id);
    });
  });
  Object.entries(natureCounts).forEach(([nature,ids])=>{
    if(ids.length>=4) pushRule({id:`chakraNature:${nature}`, type:'chakraNature', label:`${nature} Release users`, test:c=>c.chakraNatures.includes(nature)});
  });
  
  // Ninja Ranks
  ['Kage', 'Jōnin', 'Chūnin', 'Genin'].forEach(rank => {
    pushRule({id:`rank:${rank}`, type:'rank', label:`Rank: ${rank}`, test:c=>c.rank===rank});
  });
  
  // Organizations
  pushRule({id:'org:Akatsuki', type:'organization', label:'Akatsuki members', test:c=>c.isAkatsuki});
  pushRule({id:'org:Jinchuuriki', type:'organization', label:'Jinchūriki', test:c=>c.isJinchuuriki});
  pushRule({id:'org:Kara', type:'organization', label:'Kara members', test:c=>c.isKara});
  pushRule({id:'org:Sage', type:'organization', label:'Sages', test:c=>c.isSage});
  
  // Power Level thresholds
  [90, 85, 80, 75].forEach(th=> 
    pushRule({id:`powerLevel_gte:${th}`, type:'powerLevel_gte', label:`Power ≥ ${th}`, test:c=>c.powerLevel >= th})
  );
  
  [40, 50, 60].forEach(th=> 
    pushRule({id:`powerLevel_lt:${th}`, type:'powerLevel_lt', label:`Power < ${th}`, test:c=>c.powerLevel < th})
  );
  
  return rules; 
}
function exclusiveCandidates(rule: GroupRule, others: GroupRule[]): string[] { const otherTests = others.map(r=>r.test); return rule.candidates.filter(id => { const ch = ALL_CHARACTERS_BY_ID[id]; return !otherTests.some(t=>t(ch)); }); }
function generatePuzzle(difficulty: number): Puzzle { const rules = buildRules(); const maxAttempts=300; const allowedTypesByDifficulty: GroupRule['type'][][] = Array(5).fill(['village','clan','kekkeiGenkai','chakraNature','rank','organization','powerLevel_gte','powerLevel_lt']); const allowedTypes = allowedTypesByDifficulty[Math.min(Math.max(difficulty,1),4)]; const filteredRules = rules.filter(r=>allowedTypes.includes(r.type)); for(let attempt=0; attempt<maxAttempts; attempt++){ const selected: GroupRule[] = []; const pool=[...filteredRules]; while(selected.length<4 && pool.length){ const idx = Math.floor(Math.random()*pool.length); selected.push(pool.splice(idx,1)[0]); } if(selected.length!==4) continue; const exclusives: Record<string,string[]> = {}; let ok=true; for(let i=0;i<4;i++){ const rule=selected[i]; const others=selected.filter((_,j)=>j!==i); const ex=exclusiveCandidates(rule, others); if(ex.length<4){ ok=false; break; } exclusives[rule.id]=ex; } if(!ok) continue; const groups: PuzzleGroup[] = selected.map(rule=>{ const ex=[...exclusives[rule.id]].sort(()=>Math.random()-0.5).slice(0,4); return {ruleId:rule.id,type:rule.type,title:rule.label,characterIds:ex,revealed:false,solved:false}; }); let conflict=false; for(const g of groups){ const r=selected.find(r=>r.id===g.ruleId)!; for(const cid of g.characterIds){ if(selected.some(or=>or.id!==r.id && or.test(ALL_CHARACTERS_BY_ID[cid]))){ conflict=true; break; } } if(conflict) break; } if(conflict) continue; const tiles = groups.flatMap(g=>g.characterIds.map(id=>ALL_CHARACTERS_BY_ID[id])); for(let i=tiles.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [tiles[i],tiles[j]]=[tiles[j],tiles[i]]; } return {groups, tiles}; } throw new Error('Failed to generate puzzle after many attempts'); }

// ----------------- Component -----------------
const ConnectionsGame: React.FC<{ difficulty?: number }> = ({ difficulty = 1 }) => {
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [lives, setLives] = useState(5);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [status, setStatus] = useState<'playing'|'win'|'lose'>('playing');
  const [message, setMessage] = useState<string | null>(null);
  const [startTime, setStartTime] = useState<number>(Date.now());
  const [endTime, setEndTime] = useState<number | null>(null);
  const maxHints = 2;
  const boardRef = useRef<HTMLDivElement>(null);

  useEffect(() => { try { const p = generatePuzzle(difficulty); setPuzzle(p); setStartTime(Date.now()); setSelected([]); setLives(5); setHintsUsed(0); setStatus('playing'); setMessage(null); setEndTime(null);} catch (e:any) { setMessage('Error generating puzzle'); console.error(e);} }, [difficulty]);

  const remainingTiles = useMemo(() => { if (!puzzle) return []; const solvedIds = new Set(puzzle.groups.filter(g=>g.solved).flatMap(g=>g.characterIds)); return puzzle.tiles.filter(c => !solvedIds.has(c.id)); }, [puzzle]);
  const solvedCount = puzzle?.groups.filter(g=>g.solved).length ?? 0;

  const toggleSelect = (id: string) => { if (status !== 'playing') return; if (!remainingTiles.find(t=>t.id===id)) return; setSelected(prev => prev.includes(id) ? prev.filter(x=>x!==id) : prev.length < 4 ? [...prev, id] : prev); };
  const submitGroup = () => { if (!puzzle || selected.length !== 4 || status !== 'playing') return; const selSet = new Set(selected); const matched = puzzle.groups.find(g => !g.solved && g.characterIds.every(id => selSet.has(id))); if (matched) { setPuzzle(prev => prev ? ({...prev, groups: prev.groups.map(g => g.ruleId === matched.ruleId ? { ...g, solved: true, revealed: true } : g)}) : prev); setMessage(matched.title); setSelected([]); if (puzzle.groups.filter(g=>g.solved).length + 1 === 4) { setStatus('win'); setEndTime(Date.now()); incrementStreak(); try { recordConnectionsSession(Date.now() - startTime, true); } catch {} } } else { setLives(l => l-1); setMessage('❌ Incorrect group'); if (boardRef.current) { boardRef.current.classList.remove('animate-[shake_0.4s]'); void boardRef.current.offsetWidth; boardRef.current.classList.add('animate-[shake_0.4s]'); } if (lives -1 <= 0) { setStatus('lose'); setEndTime(Date.now()); try { recordConnectionsSession(Date.now() - startTime, false); } catch {} } } };
  const useHint = () => { if (!puzzle || hintsUsed >= maxHints || status !== 'playing') return; const target = puzzle.groups.find(g => !g.revealed && !g.solved); if (!target) return; setPuzzle(prev => prev ? ({...prev, groups: prev.groups.map(g => g.ruleId === target.ruleId ? { ...g, revealed: true } : g)}) : prev); setHintsUsed(h => h+1); };
  const shuffleTiles = () => { if (!puzzle || status !== 'playing') return; setPuzzle(prev => prev ? ({...prev, tiles: [...prev.tiles].sort(()=>Math.random()-0.5)}) : prev); };
  const resetGame = () => { try { const p = generatePuzzle(difficulty); setPuzzle(p); setStartTime(Date.now()); setSelected([]); setLives(5); setHintsUsed(0); setStatus('playing'); setMessage(null); setEndTime(null);} catch { setMessage('Error regenerating puzzle'); } };
  const incrementStreak = () => { try { const key='connections:streak'; const current=parseInt(localStorage.getItem(key)||'0'); localStorage.setItem(key,String(current+1)); } catch {} };
  const streak = (() => { if (typeof window === 'undefined') return 0; return parseInt(localStorage.getItem('connections:streak')||'0'); })();
  const timeTakenMs = endTime ? endTime - startTime : null;
  const score = useMemo(() => { if (status === 'playing' || !puzzle) return 0; let s = solvedCount * 100; if (hintsUsed === 0) s += 50; s += lives * 20; s -= hintsUsed * 25; return s; }, [status, solvedCount, hintsUsed, lives, puzzle]);

  return (
    <div className="min-h-screen text-amber-100 relative">
      <div className="fixed inset-0 pointer-events-none bg-gradient-to-b from-black/65 via-black/55 to-black/70 -z-10" />
      <div className="border-b border-amber-700/40 bg-[#042836]/70 backdrop-blur-sm sticky top-0 z-40 shadow-lg shadow-black/40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
                <ArrowLeft className="w-5 h-5" />
                Home
              </Link>
              <h1 className="text-2xl font-extrabold tracking-wide bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 bg-clip-text text-transparent drop-shadow">CONNECTIONS</h1>
            </div>
            <div className="flex gap-2">
              <button onClick={resetGame} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-br from-amber-500 via-yellow-500 to-amber-600 text-black font-semibold shadow shadow-black/40 hover:brightness-110 transition">
                <RotateCcw className="w-4 h-4" />
                New Game
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="min-h-screen bg-black/10 backdrop-blur-[0.5px]">
        <div className="origin-top mx-auto" style={{ transform: 'scale(0.69)', transformOrigin: 'top center' }}>
          <section className="max-w-7xl mx-auto px-2 sm:px-4 mb-6 pt-4">
            <div className="mt-3 rounded-xl border border-orange-400/30 bg-black/30 backdrop-blur-md px-4 py-2 text-orange-200 text-sm shadow-lg">
              <span>Find the 4 groups of 4 characters that share a hidden category.</span>
            </div>
            <div className="flex gap-3 flex-wrap text-sm mt-4">
              <div className="px-4 py-2 rounded-xl bg-black/40 backdrop-blur-md border border-white/20 shadow-lg">
                <div className="flex items-center gap-1" aria-label={`Lives: ${lives}/5`}>
                  <span className="sr-only">Lives</span>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span key={i} aria-hidden="true" className={`text-2xl leading-none ${i < lives ? 'text-pink-400' : 'text-slate-500'}`}>{i < lives ? '❤️' : '🖤'}</span>
                  ))}
                </div>
              </div>
              <div className="px-4 py-2 rounded-xl bg-black/40 backdrop-blur-md border border-white/20 shadow-lg">
                <span className="text-white">Hints: </span>
                <span className="text-amber-300 font-bold">{hintsUsed}/{maxHints}</span>
              </div>
              <div className="px-4 py-2 rounded-xl bg-black/40 backdrop-blur-md border border-white/20 shadow-lg">
                <span className="text-white">Solved: </span>
                <span className="text-emerald-300 font-bold">{solvedCount}/4</span>
              </div>
            </div>
          </section>
          <section className="max-w-7xl mx-auto px-2 sm:px-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5 mb-10">
              {puzzle?.groups.map((g, idx) => {
                const hidden = !(g.solved || g.revealed);
                return (
                  <div
                    key={g.ruleId}
                    className={`relative rounded-2xl flex items-center justify-center text-center font-bold tracking-wide transition-all duration-300 h-28 md:h-32 xl:h-32 shadow-lg overflow-hidden ${g.solved ? 'text-emerald-100' : g.revealed ? 'text-amber-100' : 'text-white/90'}`}
                  >
                    {hidden ? (
                      <CategoryBanner index={(idx + 1) as 1 | 2 | 3 | 4} disabled={status !== 'playing'} className="w-full h-full" />
                    ) : (
                      <div className={`absolute inset-0 ${g.solved ? 'bg-emerald-800/25' : 'bg-amber-800/25'} backdrop-blur-[1px]`} />
                    )}
                    <div className="absolute inset-0 z-10 flex items-center justify-center px-2 sm:px-3 pointer-events-none">
                      {hidden ? (
                        <span className="sr-only">Hidden category</span>
                      ) : (
                        <span
                          className={`inline-block px-6 py-3 rounded-2xl leading-tight drop-shadow-2xl text-lg md:text-xl lg:text-2xl tracking-wider font-extrabold uppercase ${g.solved ? 'bg-gradient-to-br from-emerald-600/90 to-emerald-700/90 text-emerald-50' : 'bg-gradient-to-br from-amber-600/90 to-amber-700/90 text-amber-50'}`}
                          style={{ letterSpacing: '0.12em' }}
                        >
                          {g.title}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            {message && (
              <div className="mb-6 text-center">
                <div className="inline-block px-6 py-3 rounded-xl bg-black/50 backdrop-blur-md text-white font-bold border border-white/30 animate-pulse shadow-lg">{message}</div>
              </div>
            )}
            <div ref={boardRef} className="grid grid-cols-4 gap-4 mb-8">
              {remainingTiles.map(ch => {
                const sel = selected.includes(ch.id);
                return (
                  <button key={ch.id} onClick={() => toggleSelect(ch.id)} disabled={status !== 'playing'} className={`group relative rounded-2xl overflow-hidden border-2 transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-orange-400/50 ${sel ? 'border-orange-400 ring-2 ring-orange-300 scale-105 shadow-xl shadow-orange-500/30' : 'border-white/30 hover:border-white/50 hover:scale-102'} ${status!=='playing' ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`} style={{ height: 'clamp(180px, 12vw + 140px, 220px)', boxShadow: sel ? '0 0 0 2px rgba(251,146,60,0.4), 0 8px 24px rgba(251,146,60,0.25)' : '0 4px 16px rgba(0,0,0,0.4)' }} aria-pressed={sel}>
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
                    <div className="relative z-10 h-full flex flex-col">
                      <Image src={ch.imageUrl} alt={ch.name} width={120} height={120} className="flex-1 w-full object-contain p-2 pointer-events-none drop-shadow-lg" />
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/60 to-transparent p-3">
                        <span className="text-white text-sm font-bold text-center block leading-tight tracking-wide drop-shadow-lg">{ch.name}</span>
                      </div>
                    </div>
                    {sel && (
                      <div className="absolute top-2 right-2 w-6 h-6 bg-orange-400 rounded-full flex items-center justify-center z-20 shadow-lg">
                        <span className="text-white text-sm font-bold">✓</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-4 justify-center mb-12">
              <button onClick={submitGroup} disabled={selected.length !== 4 || status !== 'playing'} className={`px-6 py-3 rounded-xl font-bold text-sm tracking-wide shadow-lg transition-all duration-300 backdrop-blur-md border ${selected.length===4 && status==='playing' ? 'bg-emerald-500/40 border-emerald-400/60 text-white hover:bg-emerald-400/50 hover:scale-105 shadow-emerald-500/25' : 'bg-black/40 border-white/20 text-white/50 cursor-not-allowed'}`}>Confirm Group</button>
              <button onClick={useHint} disabled={hintsUsed>=maxHints || status!=='playing'} className={`px-6 py-3 rounded-xl font-bold text-sm tracking-wide transition-all duration-300 backdrop-blur-md border ${hintsUsed<maxHints && status==='playing' ? 'bg-amber-500/40 border-amber-400/60 text-white hover:bg-amber-400/50 hover:scale-105 shadow-amber-500/25' : 'bg-black/40 border-white/20 text-white/50 cursor-not-allowed'}`}>Hint</button>
              <button onClick={shuffleTiles} disabled={status!=='playing'} className={`px-6 py-3 rounded-xl font-bold text-sm tracking-wide transition-all duration-300 backdrop-blur-md border ${status==='playing' ? 'bg-indigo-500/40 border-indigo-400/60 text-white hover:bg-indigo-400/50 hover:scale-105 shadow-indigo-500/25' : 'bg-black/40 border-white/20 text-white/50 cursor-not-allowed'}`}>Shuffle</button>
              <button onClick={()=>setSelected([])} disabled={selected.length===0 || status!=='playing'} className={`px-6 py-3 rounded-xl font-bold text-sm tracking-wide transition-all duration-300 backdrop-blur-md border ${selected.length>0 && status==='playing' ? 'bg-pink-500/40 border-pink-400/60 text-white hover:bg-pink-400/50 hover:scale-105 shadow-pink-500/25' : 'bg-black/40 border-white/20 text-white/50 cursor-not-allowed'}`}>Clear</button>
            </div>
          </section>
          {/* Poster overlay moved outside scaled container (see below) */}
          {/* Instructions dropdown removed; see /games/connections/about for guide */}
        </div>
      </div>
      {(status==='win' || status==='lose') && puzzle && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-start p-3 sm:p-6 overflow-y-auto">
          <div className="absolute inset-0 bg-black/85 backdrop-blur-sm" />
          <div className="relative w-full max-w-6xl mx-auto flex flex-col items-center mt-12 sm:mt-16 md:mt-20 lg:mt-24">
            <div className="relative w-full rounded-[50px] overflow-hidden shadow-2xl border-4 border-amber-400/40 aspect-[16/9] bg-black/10">
              <Image src={status==='lose'?'/gameover/gameover.webp':'/congratulations/congratulations.webp'} alt={status==='lose'?'Poster':'Poster'} fill className="object-cover" priority />
              <div className="absolute inset-0 flex items-start justify-center px-2 sm:px-6 pt-16 sm:pt-20 md:pt-24 lg:pt-28">
                <div className="w-full max-w-4xl grid grid-cols-2 gap-2.5 sm:gap-3.5 md:gap-5 xl:gap-7">
                  {puzzle.groups.map(g => (
                    <div key={g.ruleId} className="rounded-lg bg-black/35 border border-white/10 p-1 sm:p-1.5 md:p-2 backdrop-blur-sm shadow-lg flex flex-col min-h-0">
                      <h3 className="font-extrabold text-amber-200 mb-0.5 sm:mb-1 text-[8px] sm:text-[9px] md:text-[10px] tracking-wider drop-shadow uppercase text-center leading-snug line-clamp-2">{g.title}</h3>
                      <div className="grid grid-cols-2 gap-1 sm:gap-1.5 md:gap-2">
                        {g.characterIds.map(id => { const ch = ALL_CHARACTERS_BY_ID[id]; return (
                          <div key={id} className="flex flex-col items-center text-center">
                            <Image src={ch.imageUrl} alt={ch.name} width={100} height={100} className="h-12 sm:h-14 md:h-16 object-contain drop-shadow-[0_0_6px_rgba(0,0,0,0.6)]" />
                            <span className="mt-0.5 sm:mt-0.5 leading-tight tracking-wide line-clamp-2 text-[7px] sm:text-[9px] md:text-[11px] font-semibold drop-shadow">{ch.name}</span>
                          </div>
                        ); })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-3xl">
              <button onClick={resetGame} className={`px-7 py-3 rounded-2xl font-bold shadow-lg transition bg-gradient-to-br ${status==='lose' ? 'from-rose-500 via-rose-600 to-red-600 text-white shadow-rose-900/40' : 'from-emerald-400 via-emerald-500 to-emerald-600 text-white shadow-emerald-900/40'} hover:brightness-110 w-full sm:w-auto`}>{status==='lose' ? 'Retry' : 'New Game'}</button>
              <Link href="/" className="px-7 py-3 rounded-2xl font-bold shadow-lg transition bg-gradient-to-br from-amber-400 via-yellow-400 to-amber-500 text-black shadow-amber-900/30 hover:brightness-110 w-full sm:w-auto text-center">Go to Menu</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ConnectionsGame;
