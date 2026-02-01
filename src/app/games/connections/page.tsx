'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ArrowLeft, RotateCcw, Shuffle } from 'lucide-react';
import { 
  FAMOUS_CHARACTERS, 
  getCharactersByVillage, 
  getCharactersByClan,
  getAkatsukiMembers,
  getJinchuuriki,
  ALL_CHARACTERS,
  type NarutoCharacter 
} from '@/lib/naruto-db';

interface Category {
  name: string;
  color: string;
  characters: NarutoCharacter[];
}

const CATEGORY_COLORS = [
  'bg-yellow-500',
  'bg-green-500', 
  'bg-blue-500',
  'bg-purple-500'
];

// Generador de categorías
function generateCategories(): Category[] {
  const categories: Category[] = [];
  const usedCharIds = new Set<number>();

  // Tipos de categorías disponibles
  const categoryTypes = [
    { name: 'Akatsuki', getter: () => getAkatsukiMembers() },
    { name: 'Jinchūriki', getter: () => getJinchuuriki() },
    { name: 'Clan Uchiha', getter: () => getCharactersByClan('Uchiha') },
    { name: 'Clan Hyūga', getter: () => getCharactersByClan('Hyūga') || getCharactersByClan('Hyuga') },
    { name: 'Konoha', getter: () => getCharactersByVillage('Konoha') },
    { name: 'Suna', getter: () => getCharactersByVillage('Suna') },
    { name: 'Kiri', getter: () => getCharactersByVillage('Kiri') },
    { name: 'Kumo', getter: () => getCharactersByVillage('Kumo') },
    { name: 'Sharingan', getter: () => ALL_CHARACTERS.filter(c => c.kekkeiGenkai.some(k => k.includes('Sharingan'))) },
    { name: 'Byakugan', getter: () => ALL_CHARACTERS.filter(c => c.kekkeiGenkai.some(k => k.includes('Byakugan'))) },
    { name: 'Jōnin', getter: () => ALL_CHARACTERS.filter(c => c.rank === 'Jōnin') },
    { name: 'Kage', getter: () => ALL_CHARACTERS.filter(c => c.rank === 'Kage') },
  ];

  // Mezclar tipos
  const shuffledTypes = [...categoryTypes].sort(() => Math.random() - 0.5);

  for (const type of shuffledTypes) {
    if (categories.length >= 4) break;

    const available = type.getter().filter(c => !usedCharIds.has(c.id));
    if (available.length >= 4) {
      const selected = available.slice(0, 4);
      selected.forEach(c => usedCharIds.add(c.id));
      categories.push({
        name: type.name,
        color: CATEGORY_COLORS[categories.length],
        characters: selected
      });
    }
  }

  return categories;
}

export default function ConnectionsGame() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [tiles, setTiles] = useState<NarutoCharacter[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [solved, setSolved] = useState<Category[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [gameState, setGameState] = useState<'playing' | 'won' | 'lost'>('playing');
  const [shake, setShake] = useState(false);

  const MAX_MISTAKES = 4;

  // Iniciar juego
  const initGame = useCallback(() => {
    const cats = generateCategories();
    setCategories(cats);
    
    // Crear y mezclar tiles
    const allChars = cats.flatMap(c => c.characters);
    const shuffled = [...allChars].sort(() => Math.random() - 0.5);
    setTiles(shuffled);
    
    setSelected([]);
    setSolved([]);
    setMistakes(0);
    setGameState('playing');
  }, []);

  useEffect(() => {
    initGame();
  }, [initGame]);

  // Mezclar tiles
  const shuffleTiles = () => {
    setTiles(prev => [...prev].sort(() => Math.random() - 0.5));
    setSelected([]);
  };

  // Seleccionar tile
  const toggleSelect = (charId: number) => {
    if (gameState !== 'playing') return;
    if (solved.some(s => s.characters.some(c => c.id === charId))) return;

    setSelected(prev => {
      if (prev.includes(charId)) {
        return prev.filter(id => id !== charId);
      }
      if (prev.length >= 4) return prev;
      return [...prev, charId];
    });
  };

  // Verificar selección
  const checkSelection = () => {
    if (selected.length !== 4 || gameState !== 'playing') return;

    // Buscar categoría que coincida
    for (const cat of categories) {
      if (solved.includes(cat)) continue;
      
      const catIds = new Set(cat.characters.map(c => c.id));
      if (selected.every(id => catIds.has(id))) {
        // ¡Correcto!
        const newSolved = [...solved, cat];
        setSolved(newSolved);
        setSelected([]);
        
        if (newSolved.length === 4) {
          setGameState('won');
        }
        return;
      }
    }

    // Incorrecto
    setShake(true);
    setTimeout(() => setShake(false), 500);
    
    const newMistakes = mistakes + 1;
    setMistakes(newMistakes);
    
    if (newMistakes >= MAX_MISTAKES) {
      setGameState('lost');
    }
    
    setSelected([]);
  };

  // Deseleccionar todo
  const deselectAll = () => setSelected([]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-violet-950/20 to-black text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-black/50 backdrop-blur-md border-b border-violet-500/20">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-violet-400 hover:text-violet-300">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-lg font-bold text-violet-500">Connections</h1>
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-400">Errores:</span>
            <div className="flex gap-1">
              {Array.from({ length: MAX_MISTAKES }).map((_, i) => (
                <div 
                  key={i} 
                  className={`w-3 h-3 rounded-full ${i < mistakes ? 'bg-red-500' : 'bg-slate-700'}`}
                />
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        <p className="text-center text-slate-400 mb-4 text-sm">
          Encuentra los 4 grupos de 4 ninjas que comparten algo en común
        </p>

        {/* Solved categories */}
        <div className="space-y-2 mb-4">
          {solved.map(cat => (
            <div 
              key={cat.name}
              className={`${cat.color} rounded-xl p-4 text-center`}
            >
              <h3 className="font-bold text-lg text-black">{cat.name}</h3>
              <p className="text-black/70 text-sm">
                {cat.characters.map(c => c.name).join(', ')}
              </p>
            </div>
          ))}
        </div>

        {/* Tiles grid */}
        <div className={`grid grid-cols-4 gap-2 mb-4 ${shake ? 'animate-shake' : ''}`}>
          {tiles.map(char => {
            const isSolved = solved.some(s => s.characters.some(c => c.id === char.id));
            if (isSolved) return null;

            const isSelected = selected.includes(char.id);
            return (
              <button
                key={char.id}
                onClick={() => toggleSelect(char.id)}
                className={`aspect-square rounded-xl p-1 transition-all ${
                  isSelected 
                    ? 'bg-violet-600 scale-95' 
                    : 'bg-slate-700 hover:bg-slate-600'
                }`}
              >
                <img
                  src={char.image}
                  alt={char.name}
                  className="w-full h-3/4 object-contain rounded"
                  onError={(e) => { e.currentTarget.src = '/images/placeholder.webp'; }}
                />
                <p className="text-[10px] md:text-xs font-medium truncate mt-1">
                  {char.name.split(' ')[0]}
                </p>
              </button>
            );
          })}
        </div>

        {/* Actions */}
        {gameState === 'playing' && (
          <div className="flex justify-center gap-2">
            <button
              onClick={shuffleTiles}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg flex items-center gap-2 text-sm"
            >
              <Shuffle className="w-4 h-4" />
              Mezclar
            </button>
            <button
              onClick={deselectAll}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm"
              disabled={selected.length === 0}
            >
              Deseleccionar
            </button>
            <button
              onClick={checkSelection}
              className="px-4 py-2 bg-violet-600 hover:bg-violet-500 rounded-lg font-bold text-sm disabled:opacity-50"
              disabled={selected.length !== 4}
            >
              Verificar
            </button>
          </div>
        )}

        {/* Game Over / Win */}
        {gameState !== 'playing' && (
          <div className={`text-center p-6 rounded-xl ${gameState === 'won' ? 'bg-green-900/50' : 'bg-red-900/50'}`}>
            <h2 className={`text-2xl font-bold mb-4 ${gameState === 'won' ? 'text-green-400' : 'text-red-400'}`}>
              {gameState === 'won' ? '¡Ganaste!' : 'Game Over'}
            </h2>
            
            {gameState === 'lost' && (
              <div className="mb-4 space-y-2">
                <p className="text-slate-300 mb-2">Las categorías eran:</p>
                {categories.filter(c => !solved.includes(c)).map(cat => (
                  <div key={cat.name} className={`${cat.color} rounded-lg p-2 text-black text-sm`}>
                    <strong>{cat.name}:</strong> {cat.characters.map(c => c.name).join(', ')}
                  </div>
                ))}
              </div>
            )}

            <button
              onClick={initGame}
              className="px-6 py-3 bg-violet-600 hover:bg-violet-500 rounded-xl font-bold flex items-center gap-2 mx-auto"
            >
              <RotateCcw className="w-5 h-5" />
              Jugar de nuevo
            </button>
          </div>
        )}
      </main>

      <style jsx>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        .animate-shake {
          animation: shake 0.5s ease-in-out;
        }
      `}</style>
    </div>
  );
}
