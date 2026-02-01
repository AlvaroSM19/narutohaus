'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ArrowLeft, RotateCcw, Trophy } from 'lucide-react';
import { FAMOUS_CHARACTERS, type NarutoCharacter } from '@/lib/naruto-db';

interface Card {
  id: number;
  character: NarutoCharacter;
  isFlipped: boolean;
  isMatched: boolean;
}

export default function MemoryPage() {
  const [cards, setCards] = useState<Card[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [matches, setMatches] = useState(0);
  const [isChecking, setIsChecking] = useState(false);
  const [gameComplete, setGameComplete] = useState(false);
  const [bestScore, setBestScore] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');

  const DIFFICULTY_PAIRS = {
    easy: 6,
    medium: 8,
    hard: 12,
  };

  // Inicializar juego
  const initGame = useCallback(() => {
    const numPairs = DIFFICULTY_PAIRS[difficulty];
    const selectedChars = FAMOUS_CHARACTERS
      .sort(() => Math.random() - 0.5)
      .slice(0, numPairs);

    // Crear pares
    const gameCards: Card[] = [];
    selectedChars.forEach((char, index) => {
      gameCards.push(
        { id: index * 2, character: char, isFlipped: false, isMatched: false },
        { id: index * 2 + 1, character: char, isFlipped: false, isMatched: false }
      );
    });

    // Mezclar
    setCards(gameCards.sort(() => Math.random() - 0.5));
    setFlipped([]);
    setMoves(0);
    setMatches(0);
    setGameComplete(false);
    setIsChecking(false);

    // Cargar mejor puntuación
    const saved = localStorage.getItem(`memory-best-${difficulty}`);
    setBestScore(saved ? parseInt(saved) : null);
  }, [difficulty]);

  useEffect(() => {
    initGame();
  }, [initGame]);

  // Voltear carta
  const flipCard = (cardId: number) => {
    if (isChecking) return;
    if (flipped.includes(cardId)) return;
    if (cards.find(c => c.id === cardId)?.isMatched) return;
    if (flipped.length >= 2) return;

    const newFlipped = [...flipped, cardId];
    setFlipped(newFlipped);

    // Actualizar estado de carta
    setCards(prev => prev.map(card =>
      card.id === cardId ? { ...card, isFlipped: true } : card
    ));

    // Si hay 2 cartas volteadas, verificar match
    if (newFlipped.length === 2) {
      setMoves(prev => prev + 1);
      setIsChecking(true);

      const [first, second] = newFlipped;
      const card1 = cards.find(c => c.id === first);
      const card2 = cards.find(c => c.id === second);

      if (card1 && card2 && card1.character.id === card2.character.id) {
        // Match!
        setTimeout(() => {
          setCards(prev => prev.map(card =>
            card.id === first || card.id === second
              ? { ...card, isMatched: true }
              : card
          ));
          setMatches(prev => {
            const newMatches = prev + 1;
            if (newMatches === DIFFICULTY_PAIRS[difficulty]) {
              // Juego completado
              const currentMoves = moves + 1;
              if (!bestScore || currentMoves < bestScore) {
                localStorage.setItem(`memory-best-${difficulty}`, currentMoves.toString());
                setBestScore(currentMoves);
              }
              setGameComplete(true);
            }
            return newMatches;
          });
          setFlipped([]);
          setIsChecking(false);
        }, 500);
      } else {
        // No match
        setTimeout(() => {
          setCards(prev => prev.map(card =>
            card.id === first || card.id === second
              ? { ...card, isFlipped: false }
              : card
          ));
          setFlipped([]);
          setIsChecking(false);
        }, 1000);
      }
    }
  };

  // Grid columns según dificultad
  const gridCols = {
    easy: 'grid-cols-3 md:grid-cols-4',
    medium: 'grid-cols-4',
    hard: 'grid-cols-4 md:grid-cols-6',
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-purple-950/20 to-black text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-black/50 backdrop-blur-md border-b border-purple-500/20">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="text-purple-400 hover:text-purple-300">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-lg font-bold text-purple-500">Memory Cards</h1>
          <button
            onClick={initGame}
            className="p-2 bg-purple-600/30 rounded-lg hover:bg-purple-600/50"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        {/* Difficulty selector */}
        <div className="flex justify-center gap-2 mb-4">
          {(['easy', 'medium', 'hard'] as const).map(d => (
            <button
              key={d}
              onClick={() => setDifficulty(d)}
              className={`px-4 py-1 rounded-full text-sm font-bold transition-all ${
                difficulty === d
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
              }`}
            >
              {d === 'easy' ? 'Fácil' : d === 'medium' ? 'Normal' : 'Difícil'}
            </button>
          ))}
        </div>

        {/* Stats */}
        <div className="flex justify-center gap-6 mb-6 text-sm">
          <div className="text-center">
            <p className="text-slate-400">Movimientos</p>
            <p className="text-2xl font-bold text-purple-400">{moves}</p>
          </div>
          <div className="text-center">
            <p className="text-slate-400">Parejas</p>
            <p className="text-2xl font-bold">{matches}/{DIFFICULTY_PAIRS[difficulty]}</p>
          </div>
          {bestScore && (
            <div className="text-center">
              <p className="text-slate-400">Mejor</p>
              <p className="text-2xl font-bold text-yellow-400">{bestScore}</p>
            </div>
          )}
        </div>

        {/* Game Complete Modal */}
        {gameComplete && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <div className="bg-slate-800 rounded-2xl p-6 text-center max-w-sm">
              <Trophy className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-purple-400 mb-2">¡Completado!</h2>
              <p className="text-slate-300 mb-4">
                Encontraste todas las parejas en <strong>{moves}</strong> movimientos
              </p>
              {moves === bestScore && (
                <p className="text-yellow-400 font-bold mb-4">🎉 ¡Nuevo récord!</p>
              )}
              <button
                onClick={initGame}
                className="px-6 py-3 bg-purple-600 hover:bg-purple-500 rounded-xl font-bold flex items-center gap-2 mx-auto"
              >
                <RotateCcw className="w-5 h-5" />
                Jugar de nuevo
              </button>
            </div>
          </div>
        )}

        {/* Cards Grid */}
        <div className={`grid ${gridCols[difficulty]} gap-2 md:gap-3`}>
          {cards.map(card => (
            <button
              key={card.id}
              onClick={() => flipCard(card.id)}
              disabled={isChecking || card.isFlipped || card.isMatched}
              className={`aspect-square rounded-xl transition-all duration-300 transform ${
                card.isFlipped || card.isMatched
                  ? 'rotate-y-0'
                  : 'hover:scale-105'
              }`}
              style={{ perspective: '1000px' }}
            >
              <div
                className={`w-full h-full rounded-xl overflow-hidden transition-all duration-300 ${
                  card.isMatched
                    ? 'ring-2 ring-green-400 opacity-75'
                    : card.isFlipped
                    ? 'ring-2 ring-purple-400'
                    : 'bg-gradient-to-br from-purple-700 to-pink-700 hover:from-purple-600 hover:to-pink-600'
                }`}
              >
                {card.isFlipped || card.isMatched ? (
                  <div className="w-full h-full bg-slate-800 flex flex-col items-center justify-center p-1">
                    <img
                      src={card.character.image}
                      alt={card.character.name}
                      className="w-full h-3/4 object-contain"
                      onError={(e) => { e.currentTarget.src = '/images/placeholder.webp'; }}
                    />
                    <p className="text-[10px] md:text-xs font-bold text-center truncate w-full mt-1">
                      {card.character.name.split(' ')[0]}
                    </p>
                  </div>
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="text-4xl md:text-5xl">🍥</span>
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}
