// Simplified progress module (client). Awarding sólo en servidor (XP rules centralizadas).
export interface TapOneHighScore { bestRank: number; bestScore: number; bountyValue: number; updatedAt: string }
export interface HigherLowerHighScore { bestStreak: number; updatedAt: string }
export interface TimedHighScore { bestTimeMs: number; updatedAt: string; fromWin?: boolean }
export interface ImpostorHighScore { bestStreak: number; bestScore: number; updatedAt: string }
export interface UserProgress { version: number; calendar: string[]; stats:{gamesPlayedTotal:number;gamesPlayedById:Record<string,number>}; highScores:{ tapone?:TapOneHighScore; higherlower?:HigherLowerHighScore; connections?:TimedHighScore; tictactoe?:TimedHighScore; impostor?:ImpostorHighScore; [k:string]:any }; stickers:string[]; meta?:Record<string,any>; user?:{username?:string;avatarId?:string}; cards?:string[] }
const STORAGE_KEY='opUserProgress'; const VERSION=1;
// Debounced push timer for authenticated users
let __pushTimer: any = null;
function isAuthed(){ if(typeof window==='undefined') return false; try{ return !!localStorage.getItem('authUser'); }catch{return false;} }
function scheduleServerSync(immediate=false){
	if(typeof window==='undefined') return;
	if(!isAuthed()) return; // only sync when logged in
	const local = getProgress(); if(!local) return;
	if(immediate){ pushProgressMerge(local); return; }
	if(__pushTimer) clearTimeout(__pushTimer);
	__pushTimer = setTimeout(()=>{ const p=getProgress(); if(p) pushProgressMerge(p); }, 250); // faster debounce
}
export function getProgress():UserProgress|null{ if(typeof window==='undefined')return null; try{const raw=localStorage.getItem(STORAGE_KEY); if(!raw)return null; const p=JSON.parse(raw); if(!p.version)return null; return p;}catch{return null;} }
function initProgress():UserProgress{ return {version:VERSION,calendar:[],stats:{gamesPlayedTotal:0,gamesPlayedById:{}},highScores:{},stickers:[],meta:{},user:{},cards:[]} }
export function saveProgress(p:UserProgress){ if(typeof window==='undefined')return; try{localStorage.setItem(STORAGE_KEY,JSON.stringify(p));}catch{} }
// Use LOCAL date (not UTC) so user sees today's play correctly in their timezone
function ensureDaily(p?:UserProgress){ if(typeof window==='undefined')return null; let pr=p||getProgress()||initProgress(); const key=new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
	if(!pr.calendar.includes(key)){ pr.calendar.push(key); if(pr.calendar.length>400) pr.calendar=pr.calendar.slice(-400); saveProgress(pr);} return pr }
import { computeGameXp } from './xp-rules';

export function recordGameSession(gameId:string,data:{score?:number;rank?:number;bountyValue?:number}){
 if(typeof window==='undefined')return;
 try {
	 const before=getProgress();
	 console.debug('[progress] recordGameSession:start', {gameId,data,before});
 } catch {}
 let p=getProgress()||initProgress();
 p=ensureDaily(p)!;
 p.stats.gamesPlayedTotal++;
 p.stats.gamesPlayedById[gameId]=(p.stats.gamesPlayedById[gameId]||0)+1;
 if(gameId==='tapone'&&data.rank&&data.score!=null&&data.bountyValue!=null){
	const prev=p.highScores.tapone;
	if(!prev||data.rank<prev.bestRank||(data.rank===prev.bestRank&&data.score>prev.bestScore)){
		p.highScores.tapone={bestRank:data.rank,bestScore:data.score,bountyValue:data.bountyValue,updatedAt:new Date().toISOString()};
	}
 }
 saveProgress(p);
 try { console.debug('[progress] recordGameSession:saved', {after:p}); } catch {}
 scheduleServerSync();
 scheduleServerSync(true);
 // Central XP dispatch (map grid->memorygrid id canonical)
 try { const grant = computeGameXp(gameId==='grid'?'memorygrid':gameId, {...data}); if(grant){ fetch('/api/xp',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify(grant)}).then(()=>{ try{ window.dispatchEvent(new Event('xp:updated')); }catch{} }).catch(()=>{}); } } catch {}
}
// Manual debugging helper (call from console window.__debugProgress())
if(typeof window!=='undefined'){ (window as any).__debugProgress = () => getProgress(); }
export function recordHigherLowerSession(streak:number){
 if(typeof window==='undefined')return; 
 let p=getProgress()||initProgress(); 
 p=ensureDaily(p)!; 
 p.stats.gamesPlayedTotal++; 
 p.stats.gamesPlayedById.higherlower=(p.stats.gamesPlayedById.higherlower||0)+1; 
 const prev=p.highScores.higherlower; 
 if(!prev||streak>prev.bestStreak) p.highScores.higherlower={bestStreak:streak,updatedAt:new Date().toISOString()}; 
 saveProgress(p); 
 scheduleServerSync(); 
 scheduleServerSync(true); 
 try { const grant = computeGameXp('higherlower',{streak}); if(grant) fetch('/api/xp',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify(grant)}).then(()=>{try{window.dispatchEvent(new Event('xp:updated'));}catch{}}).catch(()=>{}); } catch {}
}
// Record a Connections session. Always counts as a played game, but only updates
// best time when the puzzle was actually solved (won === true). This prevents
// failed attempts from overwriting a fast winning time.
export function recordConnectionsSession(t:number, won:boolean){
 if(typeof window==='undefined')return; 
 let p=getProgress()||initProgress(); 
 p=ensureDaily(p)!; 
 p.stats.gamesPlayedTotal++; 
 p.stats.gamesPlayedById.connections=(p.stats.gamesPlayedById.connections||0)+1; 
 const prev=p.highScores.connections; 
	 if(won && (!prev||t<prev.bestTimeMs)) { p.highScores.connections={bestTimeMs:t,updatedAt:new Date().toISOString(),fromWin:true}; }
 saveProgress(p); 
 scheduleServerSync(); 
 scheduleServerSync(true); 
 try { const grant = computeGameXp('connections',{won,timeMs:t}); if(grant) fetch('/api/xp',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify(grant)}).then(()=>{try{window.dispatchEvent(new Event('xp:updated'));}catch{}}).catch(()=>{});} catch {}
}
// Record a single-player TicTacToe (Anime Grid solo) session. Only update best time on a win.
export function recordTicTacToeSingleSession(t:number, won:boolean){
 if(typeof window==='undefined')return; 
 let p=getProgress()||initProgress(); 
 p=ensureDaily(p)!; 
 p.stats.gamesPlayedTotal++; 
 p.stats.gamesPlayedById.tictactoe=(p.stats.gamesPlayedById.tictactoe||0)+1; 
 const prev=p.highScores.tictactoe; 
 if(won && (!prev||t<prev.bestTimeMs)) p.highScores.tictactoe={bestTimeMs:t,updatedAt:new Date().toISOString(),fromWin:true}; 
 saveProgress(p); 
 scheduleServerSync(); 
 scheduleServerSync(true); 
 try { const grant = computeGameXp('tictactoe',{won,timeMs:t}); if(grant) fetch('/api/xp',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify(grant)}).then(()=>{try{window.dispatchEvent(new Event('xp:updated'));}catch{}}).catch(()=>{});} catch {}
}
export function recordImpostorSession(streak:number,score:number){
 if(typeof window==='undefined')return; 
 let p=getProgress()||initProgress(); 
 p=ensureDaily(p)!; 
 p.stats.gamesPlayedTotal++; 
 p.stats.gamesPlayedById.impostor=(p.stats.gamesPlayedById.impostor||0)+1; 
 const prev=p.highScores.impostor; 
 if(!prev||streak>prev.bestStreak||(streak===prev.bestStreak&&score>prev.bestScore)) p.highScores.impostor={bestStreak:streak,bestScore:score,updatedAt:new Date().toISOString()}; 
 saveProgress(p); 
 scheduleServerSync(); 
 scheduleServerSync(true); 
 try { const grant = computeGameXp('impostor',{streak,score}); if(grant) fetch('/api/xp',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify(grant)}).then(()=>{try{window.dispatchEvent(new Event('xp:updated'));}catch{}}).catch(()=>{});} catch {}
}
// Lightweight trackers for remaining games (only counting total + per-game; extend later with high score shapes if needed)
export function recordCrewQuizSession(score:number,completed:boolean){
 if(typeof window==='undefined')return; 
 let p=getProgress()||initProgress(); 
 p=ensureDaily(p)!; 
 p.stats.gamesPlayedTotal++; 
 p.stats.gamesPlayedById.crewquiz=(p.stats.gamesPlayedById.crewquiz||0)+1; 
 if(score!=null){ const prev=p.highScores.crewquiz; if(!prev||score>(prev.bestScore||0)) p.highScores.crewquiz={...(prev||{}),bestScore:score,completedRuns:((prev?.completedRuns||0)+(completed?1:0)),updatedAt:new Date().toISOString()}; }
 saveProgress(p); 
 scheduleServerSync(); 
 scheduleServerSync(true); 
 try { const grant = computeGameXp('crewquiz',{score,completed}); if(grant) fetch('/api/xp',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify(grant)}).then(()=>{try{window.dispatchEvent(new Event('xp:updated'));}catch{}}).catch(()=>{});} catch {}
}
export function recordMemoryGridSession(score:number,time:number,moves:number){
 if(typeof window==='undefined')return; 
 let p=getProgress()||initProgress(); 
 p=ensureDaily(p)!; 
 p.stats.gamesPlayedTotal++; 
 p.stats.gamesPlayedById.grid=(p.stats.gamesPlayedById.grid||0)+1; 
 const prev=p.highScores.grid; 
 if(!prev||score>prev.bestScore||(score===prev.bestScore&&time<prev.bestTime)||(score===prev.bestScore&&time===prev.bestTime&&moves<prev.leastMoves)){ p.highScores.grid={bestScore:score,bestTime:time,leastMoves:moves,updatedAt:new Date().toISOString()}; }
 saveProgress(p); 
 scheduleServerSync(); 
 scheduleServerSync(true); 
 try { const grant = computeGameXp('memorygrid',{score,timeMs:time,moves}); if(grant) fetch('/api/xp',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify(grant)}).then(()=>{try{window.dispatchEvent(new Event('xp:updated'));}catch{}}).catch(()=>{});} catch {}
}
export function recordOnePiecedleSession(attempts:number,won:boolean){
 if(typeof window==='undefined')return; 
 let p=getProgress()||initProgress(); 
 p=ensureDaily(p)!; 
 p.stats.gamesPlayedTotal++; 
 p.stats.gamesPlayedById.onepiecedle=(p.stats.gamesPlayedById.onepiecedle||0)+1; 
 const prev=p.highScores.onepiecedle; 
 if(won && (!prev||!prev.bestWinAttempts||attempts<prev.bestWinAttempts)){ p.highScores.onepiecedle={...prev,bestWinAttempts:attempts,updatedAt:new Date().toISOString()}; }
 saveProgress(p); 
 scheduleServerSync(); 
 scheduleServerSync(true); 
 try { const grant = computeGameXp('onepiecedle',{attempts,won}); if(grant) fetch('/api/xp',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify(grant)}).then(()=>{try{window.dispatchEvent(new Event('xp:updated'));}catch{}}).catch(()=>{});} catch {}
}
export function recordWordleSession(won:boolean,attempt:number,wordLength:number){
 if(typeof window==='undefined')return; 
 let p=getProgress()||initProgress(); 
 p=ensureDaily(p)!; 
 p.stats.gamesPlayedTotal++; 
 p.stats.gamesPlayedById.wordle=(p.stats.gamesPlayedById.wordle||0)+1; 
 const prev=p.highScores.wordle; 
 if(won && (!prev||!prev.bestAttempts||attempt<prev.bestAttempts|| (attempt===prev.bestAttempts && wordLength> (prev.longestWordLength||0)))){ p.highScores.wordle={bestAttempts:attempt,longestWordLength:wordLength,updatedAt:new Date().toISOString()}; }
 saveProgress(p); 
 scheduleServerSync(); 
 scheduleServerSync(true); 
 try { const grant = computeGameXp('wordle',{won,attempt,wordLength}); if(grant) fetch('/api/xp',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify(grant)}).then(()=>{try{window.dispatchEvent(new Event('xp:updated'));}catch{}}).catch(()=>{});} catch {}
}
// Expose manual sync trigger (optional UI hook)
export function syncProgressNow(){ if(typeof window==='undefined')return; if(!isAuthed()) return; const p=getProgress(); if(p) pushProgressMerge(p); }
// Async version that waits for sync to complete - use before navigation
export async function syncProgressNowAsync(): Promise<boolean> { 
  if(typeof window==='undefined') return false; 
  if(!isAuthed()) return true; // not logged in, nothing to sync
  const p=getProgress(); 
  if(!p) return true; 
  try { await pushProgressMerge(p); return true; } catch { return false; } 
}
export function awardSticker(_id:string){} export function awardCard(_id:string){}
export function resetProgress(){ if(typeof window==='undefined')return; try{localStorage.removeItem(STORAGE_KEY);}catch{} }
export function updateUserProfile(partial:{username?:string;avatarId?:string}){ if(typeof window==='undefined')return; let p=getProgress()||initProgress(); p.user={...(p.user||{}),...partial}; saveProgress(p); }
export function getUserProfile(){ return getProgress()?.user }
export async function fetchServerProgress():Promise<UserProgress|null>{ try{const r=await fetch('/api/progress',{credentials:'include'}); if(!r.ok)return null; const j=await r.json(); return j?.data?.progress||null;}catch{return null;} }
export async function pushProgressMerge(local:UserProgress):Promise<UserProgress|null>{ try{const r=await fetch('/api/progress',{method:'PUT',body:JSON.stringify({progress:local}),headers:{'Content-Type':'application/json'},credentials:'include'}); if(!r.ok)return null; const j=await r.json(); return j?.data?.progress||null;}catch{return null;} }

