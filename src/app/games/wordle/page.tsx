'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ArrowLeft, RotateCcw, HelpCircle } from 'lucide-react';
import { FAMOUS_CHARACTERS, type NarutoCharacter } from '@/lib/naruto-db';

const MAX_GUESSES = 6;

// Filtrar personajes con nombres válidos (solo letras, sin espacios, 4-12 caracteres)
const VALID_CHARACTERS = FAMOUS_CHARACTERS.filter(c => {
  const name = c.name.split(' ')[0].toLowerCase(); // Usar solo el primer nombre
  return name.length >= 4 && name.length <= 12 && /^[a-z]+$/.test(name);
});

type LetterState = 'correct' | 'present' | 'absent' | 'empty';

interface GuessLetter {
  letter: string;
  state: LetterState;
}

export default function WordlePage() {
  const [target, setTarget] = useState<NarutoCharacter | null>(null);
  const [targetWord, setTargetWord] = useState('');
  const [guesses, setGuesses] = useState<GuessLetter[][]>([]);
  const [currentGuess, setCurrentGuess] = useState('');
  const [gameState, setGameState] = useState<'playing' | 'won' | 'lost'>('playing');
  const [usedLetters, setUsedLetters] = useState<Map<string, LetterState>>(new Map());
  const [showHelp, setShowHelp] = useState(false);
  const [stats, setStats] = useState({ played: 0, won: 0 });

  // Cargar stats
  useEffect(() => {
    const saved = localStorage.getItem('naruto-wordle-stats');
    if (saved) setStats(JSON.parse(saved));
  }, []);

  // Iniciar juego
  const initGame = useCallback(() => {
    const char = VALID_CHARACTERS[Math.floor(Math.random() * VALID_CHARACTERS.length)];
    const word = char.name.split(' ')[0].toLowerCase();
    setTarget(char);
    setTargetWord(word);
    setGuesses([]);
    setCurrentGuess('');
    setGameState('playing');
    setUsedLetters(new Map());
  }, []);

  useEffect(() => {
    initGame();
  }, [initGame]);

  // Verificar guess
  const checkGuess = (guess: string): GuessLetter[] => {
    const result: GuessLetter[] = [];
    const targetLetters = targetWord.split('');
    const guessLetters = guess.toLowerCase().split('');

    // Primera pasada: marcar correctos
    for (let i = 0; i < targetWord.length; i++) {
      if (guessLetters[i] === targetLetters[i]) {
        result[i] = { letter: guessLetters[i].toUpperCase(), state: 'correct' };
        targetLetters[i] = '';
      } else {
        result[i] = { letter: guessLetters[i]?.toUpperCase() || '', state: 'absent' };
      }
    }

    // Segunda pasada: marcar presentes
    for (let i = 0; i < targetWord.length; i++) {
      if (result[i].state === 'absent' && guessLetters[i]) {
        const idx = targetLetters.indexOf(guessLetters[i]);
        if (idx !== -1) {
          result[i].state = 'present';
          targetLetters[idx] = '';
        }
      }
    }

    return result;
  };

  // Enviar guess
  const submitGuess = () => {
    if (currentGuess.length !== targetWord.length || gameState !== 'playing') return;

    const result = checkGuess(currentGuess);
    const newGuesses = [...guesses, result];
    setGuesses(newGuesses);

    // Actualizar letras usadas
    const newUsed = new Map(usedLetters);
    result.forEach(({ letter, state }) => {
      const current = newUsed.get(letter.toLowerCase());
      if (!current || state === 'correct' || (state === 'present' && current === 'absent')) {
        newUsed.set(letter.toLowerCase(), state);
      }
    });
    setUsedLetters(newUsed);

    // Verificar victoria/derrota
    if (currentGuess.toLowerCase() === targetWord) {
      setGameState('won');
      const newStats = { played: stats.played + 1, won: stats.won + 1 };
      setStats(newStats);
      localStorage.setItem('naruto-wordle-stats', JSON.stringify(newStats));
    } else if (newGuesses.length >= MAX_GUESSES) {
      setGameState('lost');
      const newStats = { played: stats.played + 1, won: stats.won };
      setStats(newStats);
      localStorage.setItem('naruto-wordle-stats', JSON.stringify(newStats));
    }

    setCurrentGuess('');
  };

  // Teclado
  const handleKeyPress = (key: string) => {
    if (gameState !== 'playing') return;

    if (key === 'ENTER') {
      submitGuess();
    } else if (key === 'BACK') {
      setCurrentGuess(prev => prev.slice(0, -1));
    } else if (currentGuess.length < targetWord.length && /^[a-zA-Z]$/.test(key)) {
      setCurrentGuess(prev => prev + key.toLowerCase());
    }
  };

  // Keyboard event listener
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Enter') handleKeyPress('ENTER');
      else if (e.key === 'Backspace') handleKeyPress('BACK');
      else handleKeyPress(e.key);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const keyboard = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK']
  ];

  const getKeyColor = (key: string) => {
    const state = usedLetters.get(key.toLowerCase());
    if (state === 'correct') return 'bg-green-600';
    if (state === 'present') return 'bg-yellow-600';
    if (state === 'absent') return 'bg-slate-700';
    return 'bg-slate-600';
  };

  if (!target) return null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-orange-950/20 to-black text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-black/50 backdrop-blur-md border-b border-orange-500/20">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-orange-400 hover:text-orange-300">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-lg font-bold text-orange-500">Shinobi Wordle</h1>
          <button onClick={() => setShowHelp(true)} className="text-slate-400 hover:text-white">
            <HelpCircle className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6">
        <p className="text-center text-slate-400 mb-4 text-sm">
          Adivina el nombre del ninja en {MAX_GUESSES} intentos ({targetWord.length} letras)
        </p>

        {/* Grid de guesses */}
        <div className="flex flex-col items-center gap-2 mb-6">
          {Array.from({ length: MAX_GUESSES }).map((_, rowIdx) => (
            <div key={rowIdx} className="flex gap-1">
              {Array.from({ length: targetWord.length }).map((_, colIdx) => {
                const guess = guesses[rowIdx];
                const isCurrentRow = rowIdx === guesses.length;
                let letter = '';
                let bgColor = 'bg-slate-800 border-slate-700';

                if (guess) {
                  letter = guess[colIdx]?.letter || '';
                  const state = guess[colIdx]?.state;
                  if (state === 'correct') bgColor = 'bg-green-600 border-green-500';
                  else if (state === 'present') bgColor = 'bg-yellow-600 border-yellow-500';
                  else bgColor = 'bg-slate-700 border-slate-600';
                } else if (isCurrentRow) {
                  letter = currentGuess[colIdx]?.toUpperCase() || '';
                  if (letter) bgColor = 'bg-slate-700 border-slate-500';
                }

                return (
                  <div
                    key={colIdx}
                    className={`w-12 h-12 md:w-14 md:h-14 flex items-center justify-center text-2xl font-bold border-2 rounded ${bgColor} transition-all`}
                  >
                    {letter}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* Resultado */}
        {gameState !== 'playing' && (
          <div className={`text-center mb-6 p-4 rounded-xl ${gameState === 'won' ? 'bg-green-900/50' : 'bg-red-900/50'}`}>
            {gameState === 'won' ? (
              <p className="text-green-400 font-bold text-xl">¡Correcto! Era {target.name}</p>
            ) : (
              <p className="text-red-400 font-bold text-xl">Era {target.name}</p>
            )}
            <div className="mt-4 flex justify-center gap-4">
              <img
                src={target.image}
                alt={target.name}
                className="w-24 h-24 rounded-lg object-contain bg-slate-800"
                onError={(e) => { e.currentTarget.src = '/images/placeholder.webp'; }}
              />
            </div>
            <button
              onClick={initGame}
              className="mt-4 px-6 py-2 bg-orange-600 hover:bg-orange-500 rounded-lg font-bold flex items-center gap-2 mx-auto"
            >
              <RotateCcw className="w-4 h-4" />
              Jugar de nuevo
            </button>
          </div>
        )}

        {/* Teclado */}
        <div className="flex flex-col items-center gap-1">
          {keyboard.map((row, i) => (
            <div key={i} className="flex gap-1">
              {row.map(key => (
                <button
                  key={key}
                  onClick={() => handleKeyPress(key)}
                  className={`${key.length > 1 ? 'px-3' : 'w-8 md:w-10'} h-12 md:h-14 rounded font-bold text-sm ${getKeyColor(key)} hover:brightness-110 transition-all`}
                >
                  {key === 'BACK' ? '⌫' : key}
                </button>
              ))}
            </div>
          ))}
        </div>

        {/* Stats */}
        <div className="mt-6 text-center text-slate-500 text-sm">
          Jugados: {stats.played} | Ganados: {stats.won} ({stats.played > 0 ? Math.round(stats.won / stats.played * 100) : 0}%)
        </div>
      </main>

      {/* Help Modal */}
      {showHelp && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={() => setShowHelp(false)}>
          <div className="bg-slate-800 rounded-2xl p-6 max-w-md" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-bold mb-4">Cómo jugar</h2>
            <p className="text-slate-300 mb-4">Adivina el nombre del ninja en {MAX_GUESSES} intentos.</p>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 bg-green-600 rounded flex items-center justify-center font-bold">A</span>
                <span>La letra está en la posición correcta</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 bg-yellow-600 rounded flex items-center justify-center font-bold">A</span>
                <span>La letra está en la palabra pero en otra posición</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 bg-slate-700 rounded flex items-center justify-center font-bold">A</span>
                <span>La letra no está en la palabra</span>
              </div>
            </div>
            <button onClick={() => setShowHelp(false)} className="mt-6 w-full py-2 bg-orange-600 rounded-lg font-bold">
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
