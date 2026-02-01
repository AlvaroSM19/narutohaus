'use client';
import React, { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { recordGameSession } from '@/lib/progress';
import Image from 'next/image';
import { getGif } from '@/lib/gif-cache';
import { preloadGifs } from '@/lib/preload-gifs';
import { useAuth } from '@/lib/useAuth';
import { fetchServerProgress } from '@/lib/progress';
import { getAllCharacters, type AnimeCharacter } from '@/lib/anime-data';

// Modelo de datos para una categoría y sus elementos
export interface TapOneElement {
  name: string;
  image: string; // ruta relativa a public
  powerLevel?: number;
}

export interface TapOneCategory {
  id: string;
  label: string;
  elements: TapOneElement[];
}

// Helper para obtener personajes
const ALL_CHARS = getAllCharacters();

// Función para seleccionar personajes ordenados por poder para una categoría
function getTopCharactersForCategory(filter: (c: AnimeCharacter) => boolean, limit: number = 9): TapOneElement[] {
  const filtered = ALL_CHARS.filter(filter).sort((a, b) => b.powerLevel - a.powerLevel);
  return filtered.slice(0, limit).map(c => ({
    name: c.name,
    image: c.imageUrl,
    powerLevel: c.powerLevel
  }));
}

// Datos de categorías Naruto - dinámicas desde la base de datos
const categories: TapOneCategory[] = [
  {
    id: 'power', label: 'Power Level', 
    elements: getTopCharactersForCategory(c => c.powerLevel >= 50, 9)
  },
  {
    id: 'sharingan', label: 'Sharingan Users', 
    elements: getTopCharactersForCategory(c => c.kekkeiGenkai.some(kg => kg.includes('Sharingan')), 9)
  },
  {
    id: 'konoha', label: 'Konoha Ninja', 
    elements: getTopCharactersForCategory(c => c.village === 'Konoha', 9)
  },
  {
    id: 'akatsuki', label: 'Akatsuki', 
    elements: getTopCharactersForCategory(c => c.isAkatsuki, 9)
  },
  {
    id: 'jinchuuriki', label: 'Jinchūriki', 
    elements: getTopCharactersForCategory(c => c.isJinchuuriki, 9)
  },
  {
    id: 'uchiha', label: 'Uchiha Clan', 
    elements: getTopCharactersForCategory(c => c.clan === 'Uchiha', 9)
  },
  {
    id: 'fire', label: 'Fire Release', 
    elements: getTopCharactersForCategory(c => c.chakraNatures.includes('Fire'), 9)
  },
  {
    id: 'kage', label: 'Kage Level', 
    elements: getTopCharactersForCategory(c => c.rank === 'Kage' || c.powerLevel >= 85, 9)
  },
  {
    id: 'jonin', label: 'Elite Jōnin', 
    elements: getTopCharactersForCategory(c => c.rank === 'Jōnin' && c.powerLevel >= 60, 9)
  },
  {
    id: 'sages', label: 'Sages', 
    elements: getTopCharactersForCategory(c => c.isSage, 9)
  },
].filter(cat => cat.elements.length >= 4); // Solo categorías con suficientes elementos


// Spin timing: cards spin showing a cover for a random duration, then reveal character
const SPIN_MIN = 2000; // fixed 2s
const SPIN_MAX = 2000; // fixed 2s to keep total spin at 2 seconds
const REVEAL_READY_DELAY = 120; // small delay after assigning indices before enabling selection

// Imágenes de transición por categoría - GIFs animados con personajes alternándose
const TRANSITION_OVERLAYS: Record<string, string> = {
  power: '/images/tapone/transition-power.gif',
  sharingan: '/images/tapone/transition-sharingan.gif',
  konoha: '/images/tapone/transition-konoha.gif',
  akatsuki: '/images/tapone/transition-akatsuki.gif',
  jinchuuriki: '/images/tapone/transition-jinchuuriki.gif',
  uchiha: '/images/tapone/transition-uchiha.gif',
  fire: '/images/tapone/transition-fire.gif',
  kage: '/images/tapone/transition-kage.gif',
  jonin: '/images/tapone/transition-jonin.gif',
  sages: '/images/tapone/transition-sages.gif',
};
const TRANSITION_OVERLAY_LIST: string[] = Object.values(TRANSITION_OVERLAYS);

// Fallback genérico
const FALLBACK_TRANSITION = '/images/tapone/default-transition.gif';

// Control whether the game auto-restarts in the background while the results poster is open.
// Disabled to avoid loops when closing the poster.
const AUTO_RESTART_AFTER_RESULTS = false;

// Utility to warm a list of images (decode if supported)
const warmImages = async (urls: string[], priority: 'high' | 'low' = 'low') => {
  if (typeof window === 'undefined') return;
  const decodes: Promise<void>[] = [];
  for (const u of urls) {
    const img = new window.Image();
    try { (img as any).fetchPriority = priority; } catch {}
    img.decoding = 'async';
    img.src = u;
    if (typeof (img as any).decode === 'function') {
      decodes.push((img as any).decode().then(() => undefined).catch(() => undefined));
    }
  }
  // Wait for first to decode or 200ms, whichever comes first
  await Promise.race([
    Promise.all(decodes),
    new Promise<void>(resolve => setTimeout(resolve, 200)),
  ]);
};

// Rank info type and lookup table
type RankInfo = { title: string; bountyValue: number; rank: number };

const RANKS: RankInfo[] = [
  { rank: 1, title: '#1 NINJA GOD', bountyValue: 25_000_000_000 },
  { rank: 2, title: '#2 LEGENDARY KAGE', bountyValue: 15_000_000_000 },
  { rank: 3, title: '#3 SAGE OF SIX PATHS', bountyValue: 10_000_000_000 },
  { rank: 4, title: '#4 LEGENDARY SANNIN', bountyValue: 8_000_000_000 },
  { rank: 5, title: '#5 HOKAGE LEVEL', bountyValue: 6_000_000_000 },
  { rank: 6, title: '#6 S-RANK SHINOBI', bountyValue: 4_500_000_000 },
  { rank: 7, title: '#7 ANBU CAPTAIN', bountyValue: 3_500_000_000 },
  { rank: 8, title: '#8 ELITE JŌNIN', bountyValue: 2_800_000_000 },
  { rank: 9, title: '#9 JŌNIN COMMANDER', bountyValue: 2_200_000_000 },
  { rank: 10, title: '#10 SPECIAL JŌNIN', bountyValue: 1_800_000_000 },
  { rank: 11, title: '#11 VETERAN JŌNIN', bountyValue: 1_400_000_000 },
  { rank: 12, title: '#12 JŌNIN', bountyValue: 1_000_000_000 },
  { rank: 13, title: '#13 ELITE CHŪNIN', bountyValue: 750_000_000 },
  { rank: 14, title: '#14 CHŪNIN', bountyValue: 500_000_000 },
  { rank: 15, title: '#15 TALENTED GENIN', bountyValue: 300_000_000 },
  { rank: 16, title: '#16 PROMISING GENIN', bountyValue: 150_000_000 },
  { rank: 17, title: '#17 GENIN', bountyValue: 80_000_000 },
  { rank: 18, title: '#18 ACADEMY STUDENT', bountyValue: 30_000_000 },
  { rank: 19, title: '#19 ACADEMY ROOKIE', bountyValue: 5_000_000 },
  { rank: 20, title: '#20 CIVILIAN', bountyValue: 100_000 },
];

const getRankInfoByRankNumber = (rank: number): RankInfo => {
  return RANKS[Math.min(Math.max(rank, 1), 20) - 1];
};

const TapOneGame: React.FC = () => {
  const gameRef = useRef<HTMLDivElement>(null);
  // Refs para controlar timeouts de animación (previenen spins infinitos al reiniciar)
  const spinTimeoutRef = useRef<number | null>(null);
  const revealTimeoutRef = useRef<number | null>(null);
  // Removed firstCycle special logic to simplify restart/spin flow

  // Índices visibles actuales de cada categoría (resultado del último shuffle)
  const [indices, setIndices] = useState<number[]>(categories.map(() => 0));
  // Fase del ciclo: 'spinning' (carta girando), 'reveal' (mostrando personajes), 'finished'
  const [phase, setPhase] = useState<'spinning' | 'reveal' | 'finished'>('spinning');
  // Control para habilitar la selección (evita clicks durante animación)
  const [canSelect, setCanSelect] = useState(false);
  // Categorías ya seleccionadas (no rotan)
  const [locked, setLocked] = useState<boolean[]>(categories.map(() => false));
  // Elementos seleccionados por el usuario (índice por categoría)
  const [selected, setSelected] = useState<(number | null)[]>(categories.map(() => null));
  // Ronda actual (cuántas selecciones llevamos)
  const [round, setRound] = useState(0);
  // Estado de fin de juego
  const finished = locked.every(Boolean);
  // Estado para mostrar los resultados
  const [showResults, setShowResults] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [playerRank, setPlayerRank] = useState<RankInfo>({ title: '', bountyValue: 0, rank: 0 });
  // Snapshot de selección para mostrar en el póster aunque el juego se reinicie en segundo plano
  const [resultsSelected, setResultsSelected] = useState<(number|null)[] | null>(null);
  // Estado para manejar localStorage en cliente
  const [isClient, setIsClient] = useState(false);
  const [bestRank, setBestRank] = useState<RankInfo | null>(null);
  // Track if results poster already shown (avoid reopening after Close)
  const [resultsShownOnce, setResultsShownOnce] = useState(false);
  // Auth state (to decide persistence of best rank)
  const { user, loading: authLoading } = useAuth();
  // Ref to export only the poster area
  const posterRef = useRef<HTMLDivElement>(null);

  // Efecto para detectar si estamos en el cliente
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Load persisted best rank ONLY if authenticated; otherwise keep it ephemeral per visit
  useEffect(() => {
    if (!isClient || authLoading) return;
    if (!user) { setBestRank(null); return; }
    try {
      const savedBestJson = localStorage.getItem('tapOneBest');
      if (savedBestJson) {
        const parsed = JSON.parse(savedBestJson) as RankInfo;
        if (parsed && typeof parsed.rank === 'number') {
          setBestRank(getRankInfoByRankNumber(parsed.rank));
        }
      }
    } catch {}
    // Fetch authoritative server progress (may have better rank from another device)
    (async () => {
      try {
        const server = await fetchServerProgress();
        const r = (server as any)?.highScores?.tapone;
        if (r && typeof r.bestRank === 'number') {
          const info = getRankInfoByRankNumber(r.bestRank);
            setBestRank(info);
            try { localStorage.setItem('tapOneBest', JSON.stringify(info)); } catch {}
        }
      } catch {}
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading, isClient]);

  // Defer warming non-critical overlays and first images to idle
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const restOverlays = TRANSITION_OVERLAY_LIST.slice(4); // warm after first render
    const idle = (window as any).requestIdleCallback || ((cb: any) => setTimeout(cb, 200));
    idle(async () => {
      try { await warmImages(restOverlays, 'low'); } catch {}
      // Warm the first candidate image of each category (low priority)
      const firsts = categories.map(c => c.elements[0]?.image).filter(Boolean) as string[];
      try { await warmImages(firsts, 'low'); } catch {}
    });
  }, []);

  // Register service worker for image caching
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .catch(() => {/* ignore */});
    }
  }, []);

  // Sistema de puntuación y rangos
  const calculateScore = (): number => {
    let totalScore = 0;
    selected.forEach((selectedIndex: number | null) => {
      if (selectedIndex !== null) {
        // Puntuación inversa: 1º=100pts, 2º=90pts, ..., 9º=20pts
        const points = 110 - (selectedIndex + 1) * 10;
        totalScore += points;
      }
    });
    return totalScore;
  };

  const getRankAndBounty = (score: number): RankInfo => {
    let rank = 20;
    if (score >= 950) rank = 1;
    else if (score >= 900) rank = 2;
    else if (score >= 850) rank = 3;
    else if (score >= 800) rank = 4;
    else if (score >= 750) rank = 5;
    else if (score >= 700) rank = 6;
    else if (score >= 650) rank = 7;
    else if (score >= 600) rank = 8;
    else if (score >= 550) rank = 9;
    else if (score >= 500) rank = 10;
    else if (score >= 450) rank = 11;
    else if (score >= 400) rank = 12;
    else if (score >= 350) rank = 13;
    else if (score >= 300) rank = 14;
    else if (score >= 250) rank = 15;
    else if (score >= 200) rank = 16;
    else if (score >= 150) rank = 17;
    else if (score >= 100) rank = 18;
    else if (score >= 50) rank = 19;
    return getRankInfoByRankNumber(rank);
  };

  // Función para generar nuevos índices aleatorios independientes (evita agrupaciones secuenciales)
  const generateRandomIndices = (prev: number[]): number[] => {
    return prev.map((oldIdx, i) => {
      if (locked[i]) return oldIdx; // no cambiar bloqueados
      const len = categories[i].elements.length;
      if (len <= 1) return 0;
      // Evitar repetir el mismo índice inmediatamente si es posible
      let r: number;
      do {
        r = Math.floor(Math.random() * len);
      } while (r === oldIdx && len > 1);
      return r;
    });
  };
  // Inicia un ciclo de spin -> reveal
  const startSpinCycle = (force=false) => {
    if (!force && finished) return; // allow forced start right after restart
    if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
    if (revealTimeoutRef.current) clearTimeout(revealTimeoutRef.current);
    setPhase('spinning');
    setCanSelect(false);
    const spinDuration = SPIN_MIN + Math.floor(Math.random() * (SPIN_MAX - SPIN_MIN + 1));
    spinTimeoutRef.current = window.setTimeout(() => {
      setIndices((prev: number[]) => {
        // Si todos son 0 (inicio), genera una base aleatoria completa para evitar repetición idéntica
        const allZero = prev.every(v => v === 0);
        if (allZero) {
          return prev.map((_, i) => Math.floor(Math.random() * categories[i].elements.length));
        }
        return generateRandomIndices(prev);
      });
      revealTimeoutRef.current = window.setTimeout(() => {
        setPhase('reveal');
        setCanSelect(true);
      }, REVEAL_READY_DELAY);
    }, spinDuration);
  };

  // Primer ciclo: calentamos overlays de la primera fila y arrancamos
  useEffect(() => {
    // Warm some overlays then start
    const firstRow = [TRANSITION_OVERLAYS.power, TRANSITION_OVERLAYS.sharingan, TRANSITION_OVERLAYS.konoha, TRANSITION_OVERLAYS.akatsuki];
  warmImages(firstRow, 'high').catch(() => {}).then(() => startSpinCycle());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Seleccionar una categoría (solo si está parado)
  const handleSelect = (catIdx: number) => {
    if (!canSelect || phase !== 'reveal' || locked[catIdx] || finished) return;
    const newLocked = [...locked];
    newLocked[catIdx] = true;
    const newSelected = [...selected];
    newSelected[catIdx] = indices[catIdx];
    setLocked(newLocked);
    setSelected(newSelected);
  setRound((r: number) => r + 1);
    if (newLocked.filter(Boolean).length === categories.length) {
      // Juego terminado: limpiar cualquier timeout pendiente
      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
      if (revealTimeoutRef.current) clearTimeout(revealTimeoutRef.current);
      setPhase('finished');
    } else {
      // próximo ciclo para las cartas no bloqueadas
      setTimeout(() => startSpinCycle(), 400);
    }
  };

  // Funciones de exportación
  const exportBountyPoster = async () => {
    // Export only the poster area if available
    const target = posterRef.current ?? gameRef.current;
    if (!target) return;
    
    try {
      const html2canvas = (await import('html2canvas')).default;
      // Stabilize dimensions to prevent layout shifts while capturing
      const width = (target as HTMLElement).scrollWidth;
      const height = (target as HTMLElement).scrollHeight;
      const prevScroll = { x: window.scrollX, y: window.scrollY };
      window.scrollTo({ left: 0, top: 0, behavior: 'auto' });
      const canvas = await html2canvas(target, {
        useCORS: true,
        allowTaint: true,
        background: undefined,
  width,
  height,
      });
      window.scrollTo({ left: prevScroll.x, top: prevScroll.y, behavior: 'auto' });
      
      const link = document.createElement('a');
  link.download = `tap-one-bounty-rank-${playerRank.rank}.png`;
      link.href = canvas.toDataURL();
      link.click();
    } catch (error) {
      console.error('Export error:', error);
    }
  };

  // Reiniciar el juego
  const handleRestart = () => {
    if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
    if (revealTimeoutRef.current) clearTimeout(revealTimeoutRef.current);
  setIndices(categories.map(() => 0)); // se sustituirá por aleatorios en primer spin
    setLocked(categories.map(() => false));
    setSelected(categories.map(() => null));
    setRound(0);
    setPhase('spinning');
    setCanSelect(false);
    setShowResults(false);
    setFinalScore(0);
    recordedRef.current = false;
    setResultsShownOnce(false);
    // Iniciar spin en el siguiente tick, ya con locked actualizado, forzando inicio aunque finished previo sea true
    setTimeout(() => startSpinCycle(true), 0);
  };

  // Cerrar poster manteniendo resultados visibles en tablero
  const handleClosePoster = () => {
    setShowResults(false);
    setPhase('finished');
    setCanSelect(false);
    setResultsShownOnce(true);
  };

  // Calcular puntuación al finalizar
  const recordedRef = useRef(false);
  useEffect(() => {
  if (finished && phase === 'finished' && !showResults && isClient && !resultsShownOnce) {
      const score = calculateScore();
      const rank = getRankAndBounty(score);
  setFinalScore(score);
  setPlayerRank(rank);
  setResultsSelected([...selected]);
      
      // Guardar mejor rango (menor número es mejor) solo en cliente y solo persistente si user logueado
      if (isClient) {
        try {
          if (user) { // persist only if authenticated
            const currentBestJson = localStorage.getItem('tapOneBest');
            let currentBest: RankInfo | null = null;
            if (currentBestJson) {
              currentBest = JSON.parse(currentBestJson) as RankInfo;
            }
            if (!currentBest || rank.rank < currentBest.rank) {
              localStorage.setItem('tapOneBest', JSON.stringify(rank));
              setBestRank(rank);
            }
          } else {
            // Ephemeral: just set state (lost on navigation)
            if (!bestRank || rank.rank < bestRank.rank) setBestRank(rank);
          }
        } catch (e) {
          // ignore
        }
        if(!recordedRef.current){
          console.debug('[TapOneGame] recording game session', {score,rank:rank.rank});
          recordGameSession('tapone', { score, rank: rank.rank, bountyValue: rank.bountyValue });
          recordedRef.current = true;
        }
      }
      
      // Mostrar resultados tras un breve delay
    setTimeout(() => { setShowResults(true); setResultsShownOnce(true); }, 800);
    }
  }, [finished, showResults, isClient, phase, resultsShownOnce, user, bestRank, selected]);

  // Bloquear scroll del body cuando mostramos resultados y permitir scroll interno en el overlay
  useEffect(() => {
    if (showResults) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = prev; };
    }
  }, [showResults]);

  // Reinicio automático en segundo plano una vez se muestra el póster (sin cerrar overlay)
  useEffect(() => {
  if (!AUTO_RESTART_AFTER_RESULTS) return;
  if (showResults) {
      // Esperar a que el póster se renderice antes de reiniciar
      const t = setTimeout(() => {
        // No reiniciar si el usuario ya cerró el póster
        if (!showResults) return;
        // Reinicio suave sin tocar resultsSelected / finalScore / playerRank
        if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
        if (revealTimeoutRef.current) clearTimeout(revealTimeoutRef.current);
        setIndices(categories.map(() => 0));
        setLocked(categories.map(() => false));
        setSelected(categories.map(() => null));
        setRound(0);
        setPhase('spinning');
        setCanSelect(false);
        recordedRef.current = false;
        startSpinCycle();
      }, 900); // un poco después que el delay de aparición (1000ms al mostrar -> 900 para solaparse suavemente)
      return () => clearTimeout(t);
    }
  }, [showResults]);

  // Limpiar timeouts al desmontar
  useEffect(() => {
    return () => {
  if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
  if (revealTimeoutRef.current) clearTimeout(revealTimeoutRef.current);
    };
  }, []);

  return (
    <div ref={gameRef} className="min-h-screen text-amber-100 relative">
      <Head>
        {[TRANSITION_OVERLAYS.power, TRANSITION_OVERLAYS.sharingan, TRANSITION_OVERLAYS.konoha, TRANSITION_OVERLAYS.akatsuki].map((u: string) => (
          <link key={u} rel="preload" as="image" href={u} />
        ))}
      </Head>
      {/* Remove local gradient/SVG background to show global wallpaper; add subtle dark overlay for readability */}
      <div className="fixed inset-0 pointer-events-none bg-gradient-to-b from-black/65 via-black/55 to-black/70 -z-10" />
      {/* Header */}
      <div className="border-b border-amber-700/40 bg-[#042836]/70 backdrop-blur-sm sticky top-0 z-40 shadow-lg shadow-black/40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link 
                href="/"
                className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                Home
              </Link>
              <h1 className="text-2xl font-extrabold tracking-wide bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 bg-clip-text text-transparent drop-shadow">TAP ONE</h1>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleRestart}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-br from-amber-500 via-yellow-500 to-amber-600 text-black font-semibold shadow shadow-black/40 hover:brightness-110 transition"
              >
                <RotateCcw className="w-4 h-4" />
                New Game
              </button>
            </div>
          </div>
        </div>
      </div>

  {/* Restore spacing below game header; previously removed margin created cramped look */}
  <section className="max-w-7xl mx-auto px-2 sm:px-4 mt-4">
        {/* Status pill */}
        <div className="rounded-xl border border-violet-400/20 bg-violet-600/10 px-4 py-2 text-violet-200/90 text-sm">
          {finished ? (
            <span>Game completed — {categories.length}/{categories.length} categories selected.</span>
          ) : phase === 'spinning' && !finished ? (
            <span>🌀 Spinning cards... reveal incoming!</span>
          ) : phase === 'reveal' ? (
            <span>Select one category ({round + 1}/{categories.length}) to lock.</span>
          ) : null}
        </div>
      </section>

      {/* Grid: 3 filas x 4 columnas */}
      <div className="mx-auto max-w-6xl">
        {/* Fila 1: Power, Sharingan, Konoha, Akatsuki */}
  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 px-2 mb-4">
          {categories.slice(0, 4).map((cat, i) => {
            const idx = locked[i] && selected[i] !== null ? selected[i]! : indices[i];
            const el = cat.elements[idx] || cat.elements[0]; // Fallback to first element
            if (!el) return null; // Skip if no elements at all
            const clickable = canSelect && phase === 'reveal' && !locked[i] && !finished;
            const overlaySrc = TRANSITION_OVERLAYS[cat.id] || FALLBACK_TRANSITION;
            return (
              <button
                key={cat.id}
                onClick={() => handleSelect(i)}
                disabled={!clickable}
                className={`group relative rounded-2xl p-[2px] transition-transform duration-200 ${clickable ? 'hover:scale-[1.02]' : ''}`}
                aria-label={`Select ${cat.label}`}
                style={{
                  boxShadow: locked[i]
                    ? '0 0 0 2px rgba(139,92,246,0.65), 0 8px 24px rgba(139,92,246,0.25)'
                    : '0 12px 24px rgba(0,0,0,0.35)'
                }}
              >
                <div className={`rounded-2xl bg-gradient-to-br ${locked[i] ? 'from-violet-500/80 via-fuchsia-500/70 to-pink-500/70' : 'from-slate-600/50 via-slate-700/50 to-slate-800/50'}`}>
                  <div className="rounded-[14px] bg-slate-900/70 backdrop-blur-md overflow-hidden flex flex-col items-center justify-between h-[200px] md:h-[220px]">
                    <div className="w-full flex-1 flex items-center justify-center">
                      {phase === 'spinning' && !locked[i] ? (
                        <img
                          src={overlaySrc}
                          alt=""
                          decoding="async"
                          fetchPriority="high"
                          loading="eager"
                          width={200}
                          height={130}
                          className="w-full max-w-[180px] md:max-w-[200px] h-[110px] md:h-[130px] object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.45)]"
                          onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/tapone/card-cover.svg'; }}
                        />
                      ) : (
                        <Image
                          src={getGif(el.image) ?? el.image}
                          alt={el.name}
                          width={200}
                          height={130}
                          className="w-full max-w-[180px] md:max-w-[200px] h-[110px] md:h-[130px] object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.45)] opacity-0 animate-fade-in"
                          draggable={false}
                          onError={(e: any) => { (e.target as HTMLImageElement).style.opacity = '0.35'; }}
                        />
                      )}
                    </div>
                    <div className={`w-full py-2 text-center text-[11px] md:text-sm font-extrabold uppercase tracking-wide border-t ${locked[i] ? 'bg-gradient-to-r from-violet-600/30 via-fuchsia-600/25 to-pink-600/30 border-violet-400/30 text-violet-200' : 'bg-gradient-to-r from-slate-700/40 to-slate-800/40 border-slate-600/50 text-slate-200/90'}`}>
                      {cat.label}
                    </div>
                  </div>
                </div>
                {locked[i] && (
                  <span className="absolute top-2 right-2 inline-flex items-center gap-1 bg-violet-600 text-white text-[11px] px-2 py-1 rounded-xl shadow-md">✓</span>
                )}
                {clickable && (
                  <span className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-violet-400/60 group-hover:ring-violet-300/80" />
                )}
              </button>
            );
          })}
        </div>
        
        {/* Fila 2: Jinchūriki, Uchiha, Fire Release, Kage */}
  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 px-2 mb-4">
          {categories.slice(4, 8).map((cat, i) => {
            const catIndex = i + 4;
            const idx = locked[catIndex] && selected[catIndex] !== null ? selected[catIndex]! : indices[catIndex];
            const el = cat.elements[idx] || cat.elements[0];
            if (!el) return null;
            const clickable = canSelect && phase === 'reveal' && !locked[catIndex] && !finished;
            const overlaySrc = TRANSITION_OVERLAYS[cat.id] || FALLBACK_TRANSITION;
            return (
              <button
                key={cat.id}
                onClick={() => handleSelect(catIndex)}
                disabled={!clickable}
                className={`group relative rounded-2xl p-[2px] transition-transform duration-200 ${clickable ? 'hover:scale-[1.02]' : ''}`}
                aria-label={`Select ${cat.label}`}
                style={{
                  boxShadow: locked[catIndex]
                    ? '0 0 0 2px rgba(139,92,246,0.65), 0 8px 24px rgba(139,92,246,0.25)'
                    : '0 12px 24px rgba(0,0,0,0.35)'
                }}
              >
                <div className={`rounded-2xl bg-gradient-to-br ${locked[catIndex] ? 'from-violet-500/80 via-fuchsia-500/70 to-pink-500/70' : 'from-slate-600/50 via-slate-700/50 to-slate-800/50'}`}>
                  <div className="rounded-[14px] bg-slate-900/70 backdrop-blur-md overflow-hidden flex flex-col items-center justify-between h-[200px] md:h-[220px]">
                    <div className="w-full flex-1 flex items-center justify-center">
                      {phase === 'spinning' && !locked[catIndex] ? (
                        <img
                          src={overlaySrc}
                          alt=""
                          decoding="async"
                          fetchPriority="low"
                          loading="lazy"
                          width={200}
                          height={130}
                          className="w-full max-w-[180px] md:max-w-[200px] h-[110px] md:h-[130px] object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.45)]"
                          onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/tapone/card-cover.svg'; }}
                        />
                      ) : (
                        <Image
                          src={getGif(el.image) ?? el.image}
                          alt={el.name}
                          className="w-full max-w-[180px] md:max-w-[200px] h-[110px] md:h-[130px] object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.45)] opacity-0 animate-fade-in"
                          draggable={false}
                          onError={(e: any) => { (e.target as HTMLImageElement).style.opacity = '0.35'; }}
                        />
                      )}
                    </div>
                    <div className={`w-full py-2 text-center text-[11px] md:text-sm font-extrabold uppercase tracking-wide border-t ${locked[catIndex] ? 'bg-gradient-to-r from-violet-600/30 via-fuchsia-600/25 to-pink-600/30 border-violet-400/30 text-violet-200' : 'bg-gradient-to-r from-slate-700/40 to-slate-800/40 border-slate-600/50 text-slate-200/90'}`}>
                      {cat.label}
                    </div>
                  </div>
                </div>
                {locked[catIndex] && (
                  <span className="absolute top-2 right-2 inline-flex items-center gap-1 bg-violet-600 text-white text-[11px] px-2 py-1 rounded-xl shadow-md">✓</span>
                )}
                {clickable && (
                  <span className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-violet-400/60 group-hover:ring-violet-300/80" />
                )}
              </button>
            );
          })}
        </div>
        
  {/* Fila 3: Jōnin, Best Rank, Best Rank (detail), Sages */}
  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 px-2">
          {/* Jōnin (índice 8) */}
          {(() => {
            const catIndex = 8;
            const cat = categories[catIndex];
            if (!cat) return null;
            const idx = locked[catIndex] && selected[catIndex] !== null ? selected[catIndex]! : indices[catIndex];
            const el = cat.elements[idx] || cat.elements[0];
            if (!el) return null;
            const clickable = canSelect && phase === 'reveal' && !locked[catIndex] && !finished;
            const overlaySrc = TRANSITION_OVERLAYS[cat.id] || FALLBACK_TRANSITION;
            return (
              <button
                key={cat.id}
                onClick={() => handleSelect(catIndex)}
                disabled={!clickable}
                className={`group relative rounded-2xl p-[2px] transition-transform duration-200 ${clickable ? 'hover:scale-[1.02]' : ''}`}
                aria-label={`Select ${cat.label}`}
                style={{
                  boxShadow: locked[catIndex]
                    ? '0 0 0 2px rgba(139,92,246,0.65), 0 8px 24px rgba(139,92,246,0.25)'
                    : '0 12px 24px rgba(0,0,0,0.35)'
                }}
              >
                <div className={`rounded-2xl bg-gradient-to-br ${locked[catIndex] ? 'from-violet-500/80 via-fuchsia-500/70 to-pink-500/70' : 'from-slate-600/50 via-slate-700/50 to-slate-800/50'}`}>
                  <div className="rounded-[14px] bg-slate-900/70 backdrop-blur-md overflow-hidden flex flex-col items-center justify-between h-[200px] md:h-[220px]">
                    <div className="w-full flex-1 flex items-center justify-center">
                      {phase === 'spinning' && !locked[catIndex] ? (
                        <img
                          src={overlaySrc}
                          alt=""
                          decoding="async"
                          fetchPriority="low"
                          loading="lazy"
                          width={200}
                          height={130}
                          className="w-full max-w-[180px] md:max-w-[200px] h-[110px] md:h-[130px] object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.45)]"
                          onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/tapone/card-cover.svg'; }}
                        />
                      ) : (
                        <Image
                          src={(getGif(el.image) ?? el.image)}
                          alt={el.name}
                          width={200}
                          height={130}
                          className="w-full max-w-[180px] md:max-w-[200px] h-[110px] md:h-[130px] object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.45)] opacity-0 animate-fade-in"
                          draggable={false}
                          onError={(e: any) => { (e.target as HTMLImageElement).style.opacity = '0.35'; }}
                        />
                      )}
                    </div>
                    <div className={`w-full py-2 text-center text-[11px] md:text-sm font-extrabold uppercase tracking-wide border-t ${locked[catIndex] ? 'bg-gradient-to-r from-violet-600/30 via-fuchsia-600/25 to-pink-600/30 border-violet-400/30 text-violet-200' : 'bg-gradient-to-r from-slate-700/40 to-slate-800/40 border-slate-600/50 text-slate-200/90'}`}>
                      {cat.label}
                    </div>
                  </div>
                </div>
                {locked[catIndex] && (
                  <span className="absolute top-2 right-2 inline-flex items-center gap-1 bg-violet-600 text-white text-[11px] px-2 py-1 rounded-xl shadow-md">✓</span>
                )}
                {clickable && (
                  <span className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-violet-400/60 group-hover:ring-violet-300/80" />
                )}
              </button>
            );
          })()}
          
          {/* Best Rank Display (single wide) */}
          <div className="relative rounded-2xl p-[2px] bg-gradient-to-br from-amber-500/60 via-yellow-500/60 to-orange-500/60 col-span-2">
            <div className="rounded-[14px] bg-slate-900/70 backdrop-blur-md overflow-hidden h-[200px] md:h-[220px] flex flex-col md:flex-row items-stretch">
              <div className="flex-1 flex items-center justify-center px-4 py-5">
                <div className="text-center md:text-left space-y-2">
                  <h3 className="text-sm font-semibold text-amber-300 flex items-center gap-1 justify-center md:justify-start"><span>🏆</span><span>Best Rank</span></h3>
                  {bestRank ? (
                    <>
                      <div className="flex flex-col md:flex-row md:items-end gap-1 md:gap-3">
                        <div className="text-3xl md:text-4xl font-extrabold text-amber-200 drop-shadow">#{bestRank.rank}</div>
                        <div className="text-[11px] md:text-xs text-amber-100/90 font-bold leading-snug md:leading-tight max-w-xs">{bestRank.title}</div>
                      </div>
                      <div className="text-[11px] md:text-xs text-emerald-300 font-extrabold tracking-wide">
                        ₿{bestRank.bountyValue.toLocaleString()} BERRIES
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-amber-200/90">Not set</p>
                  )}
                </div>
              </div>
              {/* Decorative separator (desktop) */}
              <div className="hidden md:block w-px bg-gradient-to-b from-amber-400/40 via-amber-300/30 to-amber-400/40 my-6"></div>
              <div className="md:w-1/2 flex items-center justify-center px-4 pb-4 md:pb-0">
                {bestRank ? (
                  <div className="grid grid-cols-3 gap-2 w-full max-w-md">
                    {/* Mini legend explaining progression */}
                    {RANKS.slice(0,3).map(r => (
                      <div key={r.rank} className={`rounded-lg border px-2 py-2 text-center ${r.rank === bestRank.rank ? 'bg-amber-500/30 border-amber-300 text-amber-100' : 'bg-amber-500/10 border-amber-400/30 text-amber-200/80'}`}> 
                        <div className="text-[10px] font-black">#{r.rank}</div>
                        <div className="text-[9px] font-semibold truncate max-w-[80px] mx-auto">{r.title.replace(/^#\d+\s*/, '')}</div>
                      </div>
                    ))}
                    <div className="col-span-3 text-[10px] text-amber-200/60 font-semibold mt-1 text-center">Top ranks preview</div>
                  </div>
                ) : (
                  <div className="text-amber-300/80 text-xs font-semibold">Play to set your first rank!</div>
                )}
              </div>
            </div>
          </div>
          
          {/* Sages (índice 9) */}
          {(() => {
            const catIndex = 9;
            const cat = categories[catIndex];
            if (!cat) return null;
            const idx = locked[catIndex] && selected[catIndex] !== null ? selected[catIndex]! : indices[catIndex];
            const el = cat.elements[idx] || cat.elements[0];
            if (!el) return null;
            const clickable = canSelect && phase === 'reveal' && !locked[catIndex] && !finished;
            const overlaySrc = TRANSITION_OVERLAYS[cat.id] || FALLBACK_TRANSITION;
            return (
              <button
                key={cat.id}
                onClick={() => handleSelect(catIndex)}
                disabled={!clickable}
                className={`group relative rounded-2xl p-[2px] transition-transform duration-200 ${clickable ? 'hover:scale-[1.02]' : ''}`}
                aria-label={`Select ${cat.label}`}
                style={{
                  boxShadow: locked[catIndex]
                    ? '0 0 0 2px rgba(139,92,246,0.65), 0 8px 24px rgba(139,92,246,0.25)'
                    : '0 12px 24px rgba(0,0,0,0.35)'
                }}
              >
                <div className={`rounded-2xl bg-gradient-to-br ${locked[catIndex] ? 'from-violet-500/80 via-fuchsia-500/70 to-pink-500/70' : 'from-slate-600/50 via-slate-700/50 to-slate-800/50'}`}>
                  <div className="rounded-[14px] bg-slate-900/70 backdrop-blur-md overflow-hidden flex flex-col items-center justify-between h-[200px] md:h-[220px]">
                    <div className="w-full flex-1 flex items-center justify-center">
                      {phase === 'spinning' && !locked[catIndex] ? (
                        <img
                          src={overlaySrc}
                          alt=""
                          decoding="async"
                          fetchPriority="low"
                          loading="lazy"
                          width={200}
                          height={130}
                          className="w-full max-w-[180px] md:max-w-[200px] h-[110px] md:h-[130px] object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.45)]"
                          onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/tapone/card-cover.svg'; }}
                        />
                      ) : (
                        <Image
                          src={(getGif(el.image) ?? el.image)}
                          alt={el.name}
                          width={200}
                          height={130}
                          className="w-full max-w-[180px] md:max-w-[200px] h-[110px] md:h-[130px] object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.45)] opacity-0 animate-fade-in"
                          draggable={false}
                          onError={(e: any) => { (e.target as HTMLImageElement).style.opacity = '0.35'; }}
                        />
                      )}
                    </div>
                    <div className={`w-full py-2 text-center text-[11px] md:text-sm font-extrabold uppercase tracking-wide border-t ${locked[catIndex] ? 'bg-gradient-to-r from-violet-600/30 via-fuchsia-600/25 to-pink-600/30 border-violet-400/30 text-violet-200' : 'bg-gradient-to-r from-slate-700/40 to-slate-800/40 border-slate-600/50 text-slate-200/90'}`}>
                      {cat.label}
                    </div>
                  </div>
                </div>
                {locked[catIndex] && (
                  <span className="absolute top-2 right-2 inline-flex items-center gap-1 bg-violet-600 text-white text-[11px] px-2 py-1 rounded-xl shadow-md">✓</span>
                )}
                {clickable && (
                  <span className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-violet-400/60 group-hover:ring-violet-300/80" />
                )}
              </button>
            );
          })()}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="flex justify-center mt-8 gap-4">
        {finished ? (
          <button
            onClick={handleRestart}
            className="px-6 py-2 rounded-xl font-semibold text-white bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-lg hover:from-emerald-400 hover:to-emerald-600 transition-colors"
          >
            New Game
          </button>
        ) : phase === 'spinning' && !finished ? (
          <span className="text-base md:text-lg text-amber-200/90 bg-amber-600/10 border border-amber-400/30 rounded-lg px-4 py-3 animate-pulse">🌀 Spinning...</span>
        ) : phase === 'reveal' ? (
          <span className="text-base md:text-lg text-violet-200/90 bg-violet-600/10 border border-violet-400/30 rounded-lg px-3 py-2">Select a category ({round + 1}/{categories.length})</span>
        ) : null}
      </div>
  {/* Local styles for fade only; spin overlay is an animated WebP, with per-cell stagger (150ms steps) and total spin fixed at 2s */}
      <style>{`
        @keyframes fadeIn { from {opacity:0; transform: scale(0.9);} to {opacity:1; transform: scale(1);} }
        .animate-fade-in { animation: fadeIn 280ms ease-out forwards; }
      `}</style>

      {/* Summary */}
  {/* Removed bottom summary grid after finishing (requested) */}

      {/* Results Screen (parchment poster) */}
      {showResults && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-sm overflow-y-auto">
          {/* Wrapper for poster + buttons with scale applied to poster only */}
          <div className="flex flex-col items-center" style={{ transform: 'scale(0.6)', transformOrigin: 'center center' }}>
            {/* Background container auto-sized to content */}
            <div
              className="relative mx-auto overflow-hidden bg-[url('/phop/tapone.webp'),_url('/phop/topone.webp')] bg-center bg-cover bg-no-repeat rounded-xl shadow-2xl"
            >
              {/* Poster area to export */}
              <div
                ref={posterRef}
                className="relative px-4 sm:px-8 py-8 sm:py-10 flex items-center justify-center"
              >
              {/* Content */}
              <div className="relative px-4 sm:px-8 md:px-12 py-8 sm:py-12 text-white">
                {/* Header centered */}
                <div className="text-center">
                  <div className="text-5xl sm:text-6xl md:text-7xl font-black tracking-[0.35em] text-white drop-shadow uppercase">WANTED</div>
                  <div className="mt-2 text-sm sm:text-base md:text-lg font-extrabold tracking-[0.5em] text-white drop-shadow uppercase">DEAD OR ALIVE</div>
                  <div className="mt-6 text-2xl sm:text-3xl md:text-4xl font-black text-white drop-shadow leading-tight">{playerRank.title}</div>
                </div>

                {/* Characters grid (middle) */}
                <div className="mt-8 sm:mt-10">
                  <div className="grid grid-cols-5 gap-3 sm:gap-4 md:gap-6">
                    {categories.map((cat, i) => {
                      const base = (resultsSelected ?? selected);
                      const idx = base[i] ?? 0;
                      const el = cat.elements[idx] || cat.elements[0];
                      if (!el) return null;
                      return (
                        <div key={cat.id} className="relative rounded-lg sm:rounded-xl border-2 border-amber-900/40 bg-amber-50/85 p-2 sm:p-3 flex flex-col items-center shadow-inner">
                          <Image src={getGif(el.image) ?? el.image} alt={el.name} width={140} height={140} className="w-full h-24 sm:h-28 md:h-32 object-contain drop-shadow" />
                          <div className="mt-2 text-[11px] sm:text-sm font-bold text-amber-900 text-center leading-tight line-clamp-2" title={`${cat.label} — ${el.name}`}>{el.name}</div>
                          {/* Removed position badge as requested */}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Bounty at bottom */}
                <div className="mt-10 sm:mt-12 text-center">
                  <div className="text-base sm:text-lg md:text-xl font-black tracking-[0.4em] text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">BOUNTY</div>
                  <div className="text-4xl sm:text-5xl md:text-6xl font-black text-green-300 flex items-baseline justify-center gap-2 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
                    <span>₿{playerRank.bountyValue.toLocaleString()}</span>
                  </div>
                </div>

                {/* Watermark / site branding */}
                <div className="mt-6 sm:mt-8 text-center">
                  <div className="text-[11px] sm:text-sm font-extrabold tracking-[0.4em] text-amber-900/70 select-none">ONEPIECEHAUS.COM</div>
                </div>
              </div>
              </div>
            </div>

            {/* Buttons - inside the scaled container so they stay close */}
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={handleClosePoster}
                className="px-8 py-4 rounded-xl font-bold text-lg bg-gradient-to-br from-red-600 via-rose-600 to-red-700 text-white shadow-lg shadow-red-900/30 hover:brightness-110 transition"
              >
                Close
              </button>
              <Link
                href="/"
                className="px-8 py-4 rounded-xl font-bold text-lg bg-gradient-to-br from-amber-600 via-amber-500 to-amber-600 text-black shadow-lg shadow-amber-900/30 hover:brightness-110 transition text-center"
              >
                Go to Menu
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TapOneGame;
