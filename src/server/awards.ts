// Central server-side definitions for stickers & cards
export const STICKER_DEFS: Record<string,{title:string;description:string}>={
  'first-game':{title:'First Voyage',description:'Play your first game.'},
  'ten-games':{title:'Deckhand',description:'Play 10 games.'},
  'fifty-games':{title:'Seasoned Pirate',description:'Play 50 games.'},
  'legend-rank':{title:'Legendary Bounty',description:'Reach Tap One Rank ≤ 5.'},
  'emperor-rank':{title:'Emperor of the Sea',description:'Reach Tap One Rank ≤ 2.'},
  'pirate-king':{title:'Pirate King',description:'Reach Tap One Rank 1.'},
  'seven-day-streak':{title:'Weekly Streak',description:'Play 7 days in a row.'}
};

export const CARD_DEFS: Record<string,{title:string;subtitle?:string;description:string;imageUrl:string;rarity:string}>={
  'founder-2025':{title:'FOUNDER',subtitle:'Grand Line Pioneer',description:'Granted to pirates who sailed before Sept 1, 2025. Early supporter of the voyage.',imageUrl:'/images/characters/op-luffy.webp',rarity:'gold'},
  'admin':{title:'ADMIN',subtitle:'Site Administrator',description:'This card is exclusive to the admins of the site.',imageUrl:'/images/characters/op-bigmom.webp',rarity:'neon'},
  // Level milestone cards (silver)
  'level-2-chopper':{title:'NEW CREWMATE',subtitle:'Tony Tony Chopper',description:'Awarded for reaching Level 2 — the crew’s little doctor joins your deck.',imageUrl:'/images/characters/op-chopper.webp',rarity:'silver'},
  'level-5-bonclay':{title:'OKAMA SPIRIT',subtitle:'Bon Clay',description:'Awarded for reaching Level 5 — a true nakama never leaves a friend behind.',imageUrl:'/images/characters/op-bonclay.webp',rarity:'silver'},
  'level-10-bellamy':{title:'SPRING PIRATE',subtitle:'Bellamy the Hyena',description:'Awarded for reaching Level 10 — still a rookie, but your bounce is getting dangerous.',imageUrl:'/images/characters/op-bellamy.webp',rarity:'silver'}
};

export function computeCurrentStreak(progress:any):number{ if(!progress) return 0; const set=new Set(progress.calendar||[]); let streak=0; for(let i=0;i<400;i++){ const d=new Date(); d.setDate(d.getDate()-i); const key=d.toISOString().slice(0,10); if(set.has(key)) streak++; else break;} return streak; }
