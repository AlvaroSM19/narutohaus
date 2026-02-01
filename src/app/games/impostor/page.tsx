'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ArrowLeft, RotateCcw, HelpCircle, X } from 'lucide-react';
import { 
  FAMOUS_CHARACTERS, 
  getCharactersByClan, 
  getCharactersByVillage,
  getCharactersByKekkeiGenkai,
  getAkatsukiMembers,
  getJinchuuriki,
  type NarutoCharacter 
} from '@/lib/naruto-db';

interface Round {
  characters: NarutoCharacter[];
  impostorIndex: number;
  category: string;
  correctAnswer: string;
}

export default function ImpostorPage() {
  const [round, setRound] = useState<Round | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameState, setGameState] = useState<'playing' | 'correct' | 'wrong' | 'gameover'>('playing');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [roundNumber, setRoundNumber] = useState(1);

  // Cargar high score
  useEffect(() => {
    const saved = localStorage.getItem('impostor-highscore');
    if (saved) setHighScore(parseInt(saved));
  }, []);

  // Generar grupo por categoría
  const getGroupByCategory = (type: string): { characters: NarutoCharacter[], category: string } | null => {
    let chars: NarutoCharacter[] = [];
    let category = '';

    switch (type) {
      case 'akatsuki':
        chars = getAkatsukiMembers();
        category = 'Son miembros de Akatsuki';
        break;
      case 'jinchuuriki':
        chars = getJinchuuriki();
        category = 'Son Jinchūriki';
        break;
      case 'uchiha':
        chars = getCharactersByClan('Uchiha');
        category = 'Son del Clan Uchiha';
        break;
      case 'hyuga':
        chars = getCharactersByClan('Hyūga');
        category = 'Son del Clan Hyūga';
        break;
      case 'uzumaki':
        chars = getCharactersByClan('Uzumaki');
        category = 'Son del Clan Uzumaki';
        break;
      case 'senju':
        chars = getCharactersByClan('Senju');
        category = 'Son del Clan Senju';
        break;
      case 'konoha':
        chars = getCharactersByVillage('Konohagakure');
        category = 'Son de Konoha';
        break;
      case 'kiri':
        chars = getCharactersByVillage('Kirigakure');
        category = 'Son de Kirigakure';
        break;
      case 'suna':
        chars = getCharactersByVillage('Sunagakure');
        category = 'Son de Sunagakure';
        break;
      case 'sharingan':
        chars = getCharactersByKekkeiGenkai('Sharingan');
        category = 'Tienen Sharingan';
        break;
      case 'byakugan':
        chars = getCharactersByKekkeiGenkai('Byakugan');
        category = 'Tienen Byakugan';
        break;
      default:
        return null;
    }

    // Filtrar personajes con imagen y tomar solo los famosos
    const famous = chars.filter(c => 
      c.image && 
      FAMOUS_CHARACTERS.some(f => f.id === c.id)
    );

    if (famous.length >= 3) {
      return { characters: famous, category };
    }
    return null;
  };

  // Obtener impostor que NO pertenezca al grupo
  const getImpostor = (groupType: string): NarutoCharacter | null => {
    const excludeTypes: Record<string, (c: NarutoCharacter) => boolean> = {
      akatsuki: c => c.isAkatsuki,
      jinchuuriki: c => c.isJinchuuriki,
      uchiha: c => c.clan === 'Uchiha',
      hyuga: c => c.clan === 'Hyūga',
      uzumaki: c => c.clan === 'Uzumaki',
      senju: c => c.clan === 'Senju',
      konoha: c => c.village === 'Konohagakure',
      kiri: c => c.village === 'Kirigakure',
      suna: c => c.village === 'Sunagakure',
      sharingan: c => c.kekkeiGenkai.includes('Sharingan'),
      byakugan: c => c.kekkeiGenkai.includes('Byakugan'),
    };

    const exclude = excludeTypes[groupType];
    if (!exclude) return null;

    const candidates = FAMOUS_CHARACTERS.filter(c => !exclude(c) && c.image);
    if (candidates.length === 0) return null;

    return candidates[Math.floor(Math.random() * candidates.length)];
  };

  // Generar nueva ronda
  const generateRound = useCallback((): Round | null => {
    const types = ['akatsuki', 'jinchuuriki', 'uchiha', 'hyuga', 'konoha', 'suna', 'sharingan', 'byakugan'];
    const shuffled = types.sort(() => Math.random() - 0.5);

    for (const type of shuffled) {
      const group = getGroupByCategory(type);
      if (!group || group.characters.length < 3) continue;

      const impostor = getImpostor(type);
      if (!impostor) continue;

      // Seleccionar 3 del grupo + 1 impostor
      const selected = group.characters
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);

      const impostorIndex = Math.floor(Math.random() * 4);
      const allChars = [...selected];
      allChars.splice(impostorIndex, 0, impostor);

      return {
        characters: allChars,
        impostorIndex,
        category: group.category,
        correctAnswer: impostor.name,
      };
    }

    return null;
  }, []);

  // Nueva ronda
  const newRound = useCallback(() => {
    const r = generateRound();
    if (r) {
      setRound(r);
      setGameState('playing');
      setSelectedIndex(null);
    }
  }, [generateRound]);

  // Iniciar juego
  const startGame = useCallback(() => {
    setScore(0);
    setStreak(0);
    setRoundNumber(1);
    newRound();
  }, [newRound]);

  useEffect(() => {
    startGame();
  }, [startGame]);

  // Seleccionar personaje
  const selectCharacter = (index: number) => {
    if (gameState !== 'playing' || !round) return;

    setSelectedIndex(index);

    if (index === round.impostorIndex) {
      // Correcto
      const points = 10 + streak * 5;
      setScore(prev => prev + points);
      setStreak(prev => prev + 1);
      setGameState('correct');

      setTimeout(() => {
        setRoundNumber(prev => prev + 1);
        newRound();
      }, 1500);
    } else {
      // Incorrecto
      setGameState('wrong');
      setStreak(0);

      // Guardar high score
      if (score > highScore) {
        setHighScore(score);
        localStorage.setItem('impostor-highscore', score.toString());
      }

      setTimeout(() => {
        setGameState('gameover');
      }, 2000);
    }
  };

  if (!round) return null;

  // Game Over
  if (gameState === 'gameover') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-red-950/20 to-black text-white flex items-center justify-center p-4">
        <div className="bg-slate-800 rounded-2xl p-8 text-center max-w-md">
          <h1 className="text-3xl font-bold text-red-500 mb-4">¡Juego terminado!</h1>
          <p className="text-5xl font-black text-white mb-2">{score}</p>
          <p className="text-slate-400 mb-2">puntos</p>
          <p className="text-lg mb-4">Rondas completadas: {roundNumber - 1}</p>
          
          {score > highScore && (
            <p className="text-yellow-400 font-bold mb-4">🎉 ¡Nuevo récord!</p>
          )}
          
          <p className="text-sm text-slate-400 mb-6">Mejor puntuación: {Math.max(score, highScore)}</p>
          
          <button
            onClick={startGame}
            className="px-6 py-3 bg-red-600 hover:bg-red-500 rounded-xl font-bold flex items-center gap-2 mx-auto"
          >
            <RotateCcw className="w-5 h-5" />
            Jugar de nuevo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-red-950/20 to-black text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-black/50 backdrop-blur-md border-b border-red-500/20">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="text-red-400 hover:text-red-300">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-lg font-bold text-red-500">Impostor</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowHelp(true)}
              className="p-2 text-slate-400 hover:text-white"
            >
              <HelpCircle className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Help Modal */}
      {showHelp && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-2xl p-6 max-w-sm relative">
            <button 
              onClick={() => setShowHelp(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold text-red-400 mb-4">Cómo jugar</h2>
            <ul className="text-sm text-slate-300 space-y-2">
              <li>• Se muestran 4 personajes</li>
              <li>• 3 comparten algo en común</li>
              <li>• 1 es el <strong className="text-red-400">IMPOSTOR</strong></li>
              <li>• Encuentra al que no pertenece al grupo</li>
              <li>• Las rachas dan puntos extra</li>
            </ul>
          </div>
        </div>
      )}

      <main className="max-w-2xl mx-auto px-4 py-6">
        {/* Stats */}
        <div className="flex justify-center gap-6 mb-6">
          <div className="text-center">
            <p className="text-xs text-slate-400">Puntos</p>
            <p className="text-2xl font-bold text-red-400">{score}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-slate-400">Ronda</p>
            <p className="text-2xl font-bold">{roundNumber}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-slate-400">Racha</p>
            <p className="text-2xl font-bold text-orange-400">{streak}🔥</p>
          </div>
        </div>

        {/* Question */}
        <div className="text-center mb-6">
          <p className="text-lg font-bold text-slate-300">¿Quién es el impostor?</p>
          <p className="text-sm text-slate-500">Encuentra al que no pertenece al grupo</p>
        </div>

        {/* Characters Grid */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          {round.characters.map((char, i) => {
            const isSelected = selectedIndex === i;
            const isImpostor = i === round.impostorIndex;
            const showResult = gameState !== 'playing';

            let border = 'border-slate-600';
            let bg = 'bg-slate-800';
            
            if (showResult) {
              if (isImpostor) {
                border = 'border-red-500';
                bg = 'bg-red-900/30';
              } else if (isSelected && !isImpostor) {
                border = 'border-green-500';
                bg = 'bg-green-900/30';
              }
            }

            return (
              <button
                key={i}
                onClick={() => selectCharacter(i)}
                disabled={gameState !== 'playing'}
                className={`${bg} border-2 ${border} rounded-xl p-4 transition-all hover:scale-105 flex flex-col items-center`}
              >
                <img
                  src={char.image}
                  alt={char.name}
                  className="w-24 h-24 md:w-28 md:h-28 object-contain rounded-lg mb-2"
                  onError={(e) => { e.currentTarget.src = '/images/placeholder.webp'; }}
                />
                <p className="font-bold text-sm md:text-base">{char.name}</p>
                {char.village && (
                  <p className="text-xs text-slate-400">{char.village}</p>
                )}
                {showResult && isImpostor && (
                  <span className="mt-1 px-2 py-0.5 bg-red-600 rounded text-xs font-bold">
                    IMPOSTOR
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Result feedback */}
        {gameState === 'correct' && (
          <div className="text-center animate-pulse">
            <p className="text-2xl font-bold text-green-400">¡Correcto! 🎯</p>
            <p className="text-slate-400">{round.category}</p>
          </div>
        )}
        {gameState === 'wrong' && (
          <div className="text-center">
            <p className="text-2xl font-bold text-red-400">¡Incorrecto!</p>
            <p className="text-slate-400">{round.category}</p>
            <p className="text-sm text-slate-500 mt-1">
              El impostor era: <strong>{round.correctAnswer}</strong>
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
