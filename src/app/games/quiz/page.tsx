'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ArrowLeft, RotateCcw, Eye, EyeOff } from 'lucide-react';
import { FAMOUS_CHARACTERS, type NarutoCharacter } from '@/lib/naruto-db';

interface Hint {
  label: string;
  value: string;
  revealed: boolean;
}

export default function QuizPage() {
  const [target, setTarget] = useState<NarutoCharacter | null>(null);
  const [hints, setHints] = useState<Hint[]>([]);
  const [options, setOptions] = useState<NarutoCharacter[]>([]);
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(1);
  const [gameState, setGameState] = useState<'playing' | 'correct' | 'wrong' | 'finished'>('playing');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [hintsRevealed, setHintsRevealed] = useState(0);
  const [totalRounds] = useState(10);

  // Generar hints para un personaje
  const generateHints = (char: NarutoCharacter): Hint[] => {
    const allHints: Hint[] = [];
    
    if (char.village) allHints.push({ label: 'Aldea', value: char.village, revealed: false });
    if (char.clan) allHints.push({ label: 'Clan', value: char.clan, revealed: false });
    if (char.rank !== 'Unknown') allHints.push({ label: 'Rango', value: char.rank, revealed: false });
    if (char.kekkeiGenkai.length > 0) allHints.push({ label: 'Kekkei Genkai', value: char.kekkeiGenkai[0], revealed: false });
    if (char.isAkatsuki) allHints.push({ label: 'Organización', value: 'Akatsuki', revealed: false });
    if (char.isJinchuuriki) allHints.push({ label: 'Tipo', value: 'Jinchūriki', revealed: false });
    if (char.sex !== 'Unknown') allHints.push({ label: 'Sexo', value: char.sex, revealed: false });
    allHints.push({ label: 'Poder', value: `${Math.round(char.powerLevel)}`, revealed: false });
    
    // Mezclar y tomar 5
    return allHints.sort(() => Math.random() - 0.5).slice(0, 5);
  };

  // Generar opciones (1 correcta + 3 incorrectas)
  const generateOptions = (correct: NarutoCharacter): NarutoCharacter[] => {
    const others = FAMOUS_CHARACTERS
      .filter(c => c.id !== correct.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    
    return [...others, correct].sort(() => Math.random() - 0.5);
  };

  // Nueva ronda
  const newRound = useCallback(() => {
    const char = FAMOUS_CHARACTERS[Math.floor(Math.random() * FAMOUS_CHARACTERS.length)];
    setTarget(char);
    setHints(generateHints(char));
    setOptions(generateOptions(char));
    setGameState('playing');
    setSelectedId(null);
    setHintsRevealed(1); // Revelar primera pista automáticamente
  }, []);

  // Iniciar juego
  const initGame = useCallback(() => {
    setScore(0);
    setRound(1);
    newRound();
  }, [newRound]);

  useEffect(() => {
    initGame();
  }, [initGame]);

  // Revelar pista
  const revealHint = () => {
    if (hintsRevealed >= hints.length) return;
    
    const newHints = [...hints];
    newHints[hintsRevealed].revealed = true;
    setHints(newHints);
    setHintsRevealed(prev => prev + 1);
  };

  // Seleccionar respuesta
  const selectAnswer = (char: NarutoCharacter) => {
    if (gameState !== 'playing') return;
    
    setSelectedId(char.id);
    
    if (char.id === target?.id) {
      // Correcto - más puntos por menos pistas
      const points = Math.max(1, 6 - hintsRevealed);
      setScore(prev => prev + points);
      setGameState('correct');
    } else {
      setGameState('wrong');
    }

    // Siguiente ronda después de 2s
    setTimeout(() => {
      if (round >= totalRounds) {
        setGameState('finished');
      } else {
        setRound(prev => prev + 1);
        newRound();
      }
    }, 2000);
  };

  if (!target) return null;

  // Pantalla de resultados finales
  if (gameState === 'finished') {
    const maxScore = totalRounds * 5;
    const percentage = Math.round((score / maxScore) * 100);
    
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-pink-950/20 to-black text-white flex items-center justify-center p-4">
        <div className="bg-slate-800 rounded-2xl p-8 text-center max-w-md">
          <h1 className="text-3xl font-bold text-pink-500 mb-4">¡Juego terminado!</h1>
          <p className="text-5xl font-black text-white mb-2">{score}</p>
          <p className="text-slate-400 mb-4">de {maxScore} puntos posibles</p>
          
          <div className="w-full bg-slate-700 rounded-full h-4 mb-6">
            <div 
              className="h-full bg-gradient-to-r from-pink-500 to-orange-500 rounded-full transition-all"
              style={{ width: `${percentage}%` }}
            />
          </div>
          
          <p className="text-lg mb-6">
            {percentage >= 80 ? '¡Eres un experto en Naruto! 🔥' :
             percentage >= 60 ? '¡Muy bien! Conoces a los ninjas 👍' :
             percentage >= 40 ? 'Nada mal, sigue practicando 💪' :
             '¡Necesitas ver más Naruto! 📺'}
          </p>
          
          <button
            onClick={initGame}
            className="px-6 py-3 bg-pink-600 hover:bg-pink-500 rounded-xl font-bold flex items-center gap-2 mx-auto"
          >
            <RotateCcw className="w-5 h-5" />
            Jugar de nuevo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-pink-950/20 to-black text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-black/50 backdrop-blur-md border-b border-pink-500/20">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="text-pink-400 hover:text-pink-300">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-lg font-bold text-pink-500">Quiz Ninja</h1>
          <div className="flex items-center gap-4 text-sm">
            <span>Ronda: <strong>{round}/{totalRounds}</strong></span>
            <span>Puntos: <strong className="text-pink-400">{score}</strong></span>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        <p className="text-center text-slate-400 mb-6 text-sm">
          ¿Quién es este ninja? Usa las pistas para adivinar
        </p>

        {/* Hints */}
        <div className="bg-slate-800/50 rounded-2xl p-4 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-pink-400">Pistas</h3>
            <button
              onClick={revealHint}
              disabled={hintsRevealed >= hints.length || gameState !== 'playing'}
              className="px-3 py-1 bg-pink-600 hover:bg-pink-500 rounded-lg text-sm flex items-center gap-1 disabled:opacity-50"
            >
              <Eye className="w-4 h-4" />
              Revelar ({hints.length - hintsRevealed} restantes)
            </button>
          </div>
          
          <div className="grid grid-cols-2 gap-2">
            {hints.map((hint, i) => (
              <div 
                key={i}
                className={`p-3 rounded-lg ${
                  i < hintsRevealed 
                    ? 'bg-slate-700' 
                    : 'bg-slate-800 border border-dashed border-slate-600'
                }`}
              >
                <span className="text-xs text-slate-400">{hint.label}</span>
                <p className="font-bold">
                  {i < hintsRevealed ? hint.value : (
                    <span className="flex items-center gap-1 text-slate-500">
                      <EyeOff className="w-4 h-4" /> ???
                    </span>
                  )}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Options */}
        <div className="grid grid-cols-2 gap-3">
          {options.map(char => {
            const isSelected = selectedId === char.id;
            const isCorrect = char.id === target.id;
            const showResult = gameState !== 'playing';
            
            let bgColor = 'bg-slate-700 hover:bg-slate-600';
            if (showResult) {
              if (isCorrect) bgColor = 'bg-green-600';
              else if (isSelected) bgColor = 'bg-red-600';
            }
            
            return (
              <button
                key={char.id}
                onClick={() => selectAnswer(char)}
                disabled={gameState !== 'playing'}
                className={`${bgColor} rounded-xl p-3 transition-all flex flex-col items-center`}
              >
                <img
                  src={char.image}
                  alt={char.name}
                  className="w-20 h-20 md:w-24 md:h-24 object-contain rounded-lg mb-2"
                  onError={(e) => { e.currentTarget.src = '/images/placeholder.webp'; }}
                />
                <p className="font-bold text-sm md:text-base text-center">{char.name}</p>
                {char.village && (
                  <p className="text-xs text-slate-400">{char.village}</p>
                )}
              </button>
            );
          })}
        </div>

        {/* Feedback */}
        {gameState === 'correct' && (
          <div className="mt-6 text-center">
            <p className="text-green-400 font-bold text-xl animate-pulse">
              ¡Correcto! +{Math.max(1, 6 - hintsRevealed)} puntos
            </p>
          </div>
        )}
        {gameState === 'wrong' && (
          <div className="mt-6 text-center">
            <p className="text-red-400 font-bold text-xl">
              Incorrecto. Era {target.name}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
