'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ArrowLeft, TrendingUp, TrendingDown, RotateCcw } from 'lucide-react';
import { FAMOUS_CHARACTERS, type NarutoCharacter } from '@/lib/naruto-db';

type GameState = 'playing' | 'correct' | 'wrong' | 'gameover';

export default function HigherLowerGame() {
  const [currentChar, setCurrentChar] = useState<NarutoCharacter | null>(null);
  const [nextChar, setNextChar] = useState<NarutoCharacter | null>(null);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameState, setGameState] = useState<GameState>('playing');
  const [usedIds, setUsedIds] = useState<Set<number>>(new Set());
  const [showPower, setShowPower] = useState(false);

  // Cargar highscore de localStorage
  useEffect(() => {
    const saved = localStorage.getItem('naruto-hl-highscore');
    if (saved) setHighScore(parseInt(saved));
  }, []);

  // Obtener personaje aleatorio no usado
  const getRandomChar = useCallback((exclude: Set<number>): NarutoCharacter | null => {
    const available = FAMOUS_CHARACTERS.filter(c => !exclude.has(c.id));
    if (available.length === 0) return null;
    return available[Math.floor(Math.random() * available.length)];
  }, []);

  // Inicializar juego
  const initGame = useCallback(() => {
    const first = getRandomChar(new Set());
    const second = getRandomChar(new Set([first?.id || 0]));
    
    setCurrentChar(first);
    setNextChar(second);
    setUsedIds(new Set([first?.id || 0, second?.id || 0]));
    setScore(0);
    setGameState('playing');
    setShowPower(false);
  }, [getRandomChar]);

  useEffect(() => {
    initGame();
  }, [initGame]);

  // Manejar respuesta
  const handleGuess = (choice: 'higher' | 'lower') => {
    if (!currentChar || !nextChar || gameState !== 'playing') return;

    const isHigher = nextChar.powerLevel > currentChar.powerLevel;
    const isCorrect = (choice === 'higher' && isHigher) || (choice === 'lower' && !isHigher);

    setShowPower(true);

    if (isCorrect) {
      setGameState('correct');
      const newScore = score + 1;
      setScore(newScore);
      
      if (newScore > highScore) {
        setHighScore(newScore);
        localStorage.setItem('naruto-hl-highscore', newScore.toString());
      }

      // Siguiente ronda después de 1.5s
      setTimeout(() => {
        const newUsed = new Set(usedIds);
        const newNext = getRandomChar(newUsed);
        
        if (!newNext) {
          setGameState('gameover');
          return;
        }

        newUsed.add(newNext.id);
        setCurrentChar(nextChar);
        setNextChar(newNext);
        setUsedIds(newUsed);
        setGameState('playing');
        setShowPower(false);
      }, 1500);
    } else {
      setGameState('gameover');
    }
  };

  if (!currentChar || !nextChar) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 to-black flex items-center justify-center">
        <div className="text-white text-xl">Cargando...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-orange-950/20 to-black text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-black/50 backdrop-blur-md border-b border-orange-500/20">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-orange-400 hover:text-orange-300">
            <ArrowLeft className="w-5 h-5" />
            <span className="hidden sm:inline">Inicio</span>
          </Link>
          <h1 className="text-lg font-bold text-orange-500">Higher or Lower</h1>
          <div className="flex items-center gap-4 text-sm">
            <span>Score: <strong className="text-orange-400">{score}</strong></span>
            <span>Best: <strong className="text-yellow-400">{highScore}</strong></span>
          </div>
        </div>
      </header>

      {/* Game Area */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        <p className="text-center text-slate-400 mb-8">
          ¿El siguiente ninja tiene un nivel de poder <span className="text-green-400">MAYOR</span> o <span className="text-red-400">MENOR</span>?
        </p>

        <div className="grid grid-cols-2 gap-4 md:gap-8">
          {/* Current Character */}
          <div className="bg-slate-800/50 rounded-2xl p-4 border border-slate-700">
            <div className="aspect-square relative mb-4 rounded-xl overflow-hidden bg-slate-900">
              <img
                src={currentChar.image}
                alt={currentChar.name}
                className="w-full h-full object-contain"
                onError={(e) => { e.currentTarget.src = '/images/placeholder.webp'; }}
              />
            </div>
            <h2 className="text-lg md:text-xl font-bold text-center mb-2">{currentChar.name}</h2>
            <div className="text-center">
              <span className="text-2xl md:text-3xl font-black text-orange-500">
                {Math.round(currentChar.powerLevel)}
              </span>
              <span className="text-slate-400 text-sm ml-2">Power Level</span>
            </div>
            {currentChar.village && (
              <p className="text-center text-slate-500 text-sm mt-2">{currentChar.village}</p>
            )}
          </div>

          {/* Next Character */}
          <div className="bg-slate-800/50 rounded-2xl p-4 border border-slate-700 relative">
            <div className="aspect-square relative mb-4 rounded-xl overflow-hidden bg-slate-900">
              <img
                src={nextChar.image}
                alt={nextChar.name}
                className="w-full h-full object-contain"
                onError={(e) => { e.currentTarget.src = '/images/placeholder.webp'; }}
              />
            </div>
            <h2 className="text-lg md:text-xl font-bold text-center mb-2">{nextChar.name}</h2>
            
            {showPower ? (
              <div className="text-center">
                <span className={`text-2xl md:text-3xl font-black ${
                  gameState === 'correct' ? 'text-green-500' : 'text-red-500'
                }`}>
                  {Math.round(nextChar.powerLevel)}
                </span>
                <span className="text-slate-400 text-sm ml-2">Power Level</span>
              </div>
            ) : (
              <div className="text-center text-2xl md:text-3xl font-black text-slate-600">?</div>
            )}
            
            {nextChar.village && (
              <p className="text-center text-slate-500 text-sm mt-2">{nextChar.village}</p>
            )}

            {/* VS Badge */}
            <div className="absolute top-1/2 -left-6 md:-left-8 transform -translate-y-1/2 w-12 h-12 md:w-16 md:h-16 bg-orange-600 rounded-full flex items-center justify-center font-black text-lg md:text-xl shadow-lg">
              VS
            </div>
          </div>
        </div>

        {/* Buttons */}
        {gameState === 'playing' && (
          <div className="flex justify-center gap-4 mt-8">
            <button
              onClick={() => handleGuess('higher')}
              className="flex items-center gap-2 px-8 py-4 bg-green-600 hover:bg-green-500 rounded-xl font-bold text-lg transition-all hover:scale-105"
            >
              <TrendingUp className="w-6 h-6" />
              HIGHER
            </button>
            <button
              onClick={() => handleGuess('lower')}
              className="flex items-center gap-2 px-8 py-4 bg-red-600 hover:bg-red-500 rounded-xl font-bold text-lg transition-all hover:scale-105"
            >
              <TrendingDown className="w-6 h-6" />
              LOWER
            </button>
          </div>
        )}

        {/* Game Over */}
        {gameState === 'gameover' && (
          <div className="mt-8 text-center">
            <div className="bg-red-900/50 border border-red-500/50 rounded-2xl p-8 inline-block">
              <h2 className="text-3xl font-black text-red-400 mb-2">¡Game Over!</h2>
              <p className="text-slate-300 mb-4">
                {nextChar.name} tiene un poder de <strong>{Math.round(nextChar.powerLevel)}</strong>
              </p>
              <p className="text-xl mb-6">
                Puntuación final: <strong className="text-orange-400">{score}</strong>
              </p>
              <button
                onClick={initGame}
                className="flex items-center gap-2 px-6 py-3 bg-orange-600 hover:bg-orange-500 rounded-xl font-bold mx-auto transition-all hover:scale-105"
              >
                <RotateCcw className="w-5 h-5" />
                Jugar de nuevo
              </button>
            </div>
          </div>
        )}

        {/* Correct feedback */}
        {gameState === 'correct' && (
          <div className="mt-8 text-center">
            <div className="text-2xl font-bold text-green-400 animate-pulse">
              ¡Correcto! +1
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
