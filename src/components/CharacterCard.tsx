"use client";
import Image from 'next/image';
import type { AnimeCharacter } from '../lib/anime-data';

interface CharacterCardProps {
  character: AnimeCharacter;
}

function formatPowerLevel(level: number | null): string {
  if (level === null || level === 0) return 'Unknown';
  if (level >= 10) return 'Legendary';
  if (level >= 8) return 'Kage Level';
  if (level >= 6) return 'Elite Jōnin';
  if (level >= 4) return 'Jōnin Level';
  if (level >= 2) return 'Chūnin Level';
  return 'Genin Level';
}

export const CharacterCard = ({ character }: CharacterCardProps) => {
  const hasPower = !!(character.powerLevel && character.powerLevel > 0);
  
  return (
    <div className="relative group">
      {/* Outer frame with golden border */}
      <div 
        className="relative rounded-2xl overflow-hidden transition-all duration-300 group-hover:scale-[1.02] group-hover:shadow-[0_0_30px_rgba(207,168,100,0.3)]"
        style={{
          background: 'linear-gradient(145deg, rgba(207,168,100,0.4) 0%, rgba(139,115,85,0.3) 50%, rgba(207,168,100,0.4) 100%)',
          padding: '3px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.5), 0 0 0 1px rgba(207,168,100,0.3)',
        }}
      >
        {/* Main card with nebula background */}
        <div 
          className="relative rounded-xl overflow-hidden"
          style={{
            background: 'linear-gradient(180deg, #1a1225 0%, #0d0a12 50%, #150d1a 100%)',
          }}
        >
          {/* Nebula/space texture overlay */}
          <div 
            className="absolute inset-0 opacity-60 pointer-events-none"
            style={{
              background: `
                radial-gradient(ellipse at 30% 20%, rgba(139,92,246,0.15) 0%, transparent 50%),
                radial-gradient(ellipse at 70% 80%, rgba(207,168,100,0.2) 0%, transparent 50%),
                radial-gradient(ellipse at 50% 50%, rgba(251,191,36,0.1) 0%, transparent 40%)
              `,
            }}
          />
          
          {/* Star dust effect */}
          <div 
            className="absolute inset-0 pointer-events-none opacity-40"
            style={{
              backgroundImage: `
                radial-gradient(1px 1px at 20px 30px, rgba(255,255,255,0.8), transparent),
                radial-gradient(1px 1px at 40px 70px, rgba(255,255,255,0.6), transparent),
                radial-gradient(1px 1px at 50px 160px, rgba(255,255,255,0.7), transparent),
                radial-gradient(1px 1px at 90px 40px, rgba(251,191,36,0.8), transparent),
                radial-gradient(1px 1px at 130px 80px, rgba(255,255,255,0.5), transparent),
                radial-gradient(2px 2px at 160px 120px, rgba(251,191,36,0.9), transparent),
                radial-gradient(1px 1px at 70px 200px, rgba(255,255,255,0.6), transparent),
                radial-gradient(1px 1px at 180px 250px, rgba(207,168,100,0.7), transparent),
                radial-gradient(1px 1px at 25px 300px, rgba(255,255,255,0.5), transparent),
                radial-gradient(2px 2px at 100px 350px, rgba(251,191,36,0.6), transparent)
              `,
            }}
          />

          {/* Content */}
          <div className="relative p-4 flex flex-col min-h-[420px]">
            
            {/* Compass/anchor decorative corner - top left */}
            <div className="absolute top-2 left-2 w-6 h-6 opacity-20">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-amber-400">
                <circle cx="12" cy="12" r="10" strokeWidth="1"/>
                <path d="M12 2v4M12 18v4M2 12h4M18 12h4" strokeWidth="1"/>
                <path d="M12 8l2 4-2 4-2-4 2-4z" fill="currentColor" opacity="0.5"/>
              </svg>
            </div>
            
            {/* Leaf decorative corner - top right */}
            <div className="absolute top-2 right-2 opacity-15 text-amber-400 text-lg">🍃</div>

            {/* Character Portrait - Circular with glowing frame */}
            <div className="flex justify-center mb-4 mt-2">
              <div 
                className="relative w-36 h-36 rounded-full overflow-hidden"
                style={{
                  background: 'linear-gradient(145deg, rgba(251,191,36,0.6) 0%, rgba(207,168,100,0.4) 50%, rgba(139,92,246,0.3) 100%)',
                  padding: '4px',
                  boxShadow: '0 0 25px rgba(251,191,36,0.4), 0 6px 16px rgba(0,0,0,0.5)',
                }}
              >
                <div className="w-full h-full rounded-full overflow-hidden bg-slate-900 relative">
                  <Image
                    src={character.imageUrl}
                    alt={character.name}
                    fill
                    sizes="144px"
                    className="object-cover"
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/images/characters/placeholder.svg'; }}
                  />
                  <div className="absolute inset-0 rounded-full ring-1 ring-amber-400/30 ring-inset" />
                </div>
              </div>
            </div>

            {/* Character Name */}
            <h4 
              className="text-center text-xl font-black tracking-wider mb-4 uppercase"
              style={{
                color: '#fbbf24',
                textShadow: '0 0 10px rgba(251,191,36,0.5), 2px 2px 4px rgba(0,0,0,0.8)',
              }}
            >
              {character.name}
            </h4>

            {/* Village & Clan Grid */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div 
                className="text-center px-2 py-2 rounded-lg"
                style={{
                  background: 'linear-gradient(180deg, rgba(139,92,246,0.2) 0%, rgba(139,92,246,0.1) 100%)',
                  border: '1px solid rgba(139,92,246,0.3)',
                }}
              >
                <span className="block text-[10px] uppercase tracking-[0.2em] font-bold mb-0.5 text-violet-300/70">
                  Village
                </span>
                <span className="block text-xs font-bold line-clamp-2 text-slate-100">
                  {character.village || 'Unknown'}
                </span>
              </div>
              <div 
                className="text-center px-2 py-2 rounded-lg"
                style={{
                  background: 'linear-gradient(180deg, rgba(207,168,100,0.2) 0%, rgba(207,168,100,0.1) 100%)',
                  border: '1px solid rgba(207,168,100,0.3)',
                }}
              >
                <span className="block text-[10px] uppercase tracking-[0.2em] font-bold mb-0.5 text-amber-300/70">
                  Clan
                </span>
                <span className="block text-xs font-bold line-clamp-2 text-slate-100">
                  {character.clan || 'Unknown'}
                </span>
              </div>
            </div>

            {/* Kekkei Genkai Tag */}
            {character.kekkeiGenkai && character.kekkeiGenkai.length > 0 && (
              <div 
                className="mb-3 px-3 py-2 rounded-lg text-center"
                style={{
                  background: 'linear-gradient(180deg, rgba(6,182,212,0.25) 0%, rgba(6,182,212,0.1) 100%)',
                  border: '1px solid rgba(6,182,212,0.4)',
                  boxShadow: '0 0 15px rgba(6,182,212,0.15)',
                }}
              >
                <span className="block text-[9px] uppercase tracking-[0.2em] text-cyan-300/70 font-bold">
                  Kekkei Genkai
                </span>
                <span className="block text-sm font-bold text-cyan-100">
                  {character.kekkeiGenkai.join(', ')}
                </span>
              </div>
            )}

            {/* Chakra Natures Tags */}
            {character.chakraNatures && character.chakraNatures.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1.5 mb-3">
                {character.chakraNatures.map(nature => {
                  const isRare = nature.includes('Yin') || nature.includes('Yang');
                  return (
                    <span 
                      key={nature}
                      className="px-2 py-1 rounded text-[9px] font-bold uppercase tracking-wide"
                      style={{
                        background: isRare 
                          ? 'linear-gradient(180deg, rgba(220,38,38,0.4) 0%, rgba(220,38,38,0.2) 100%)'
                          : 'linear-gradient(180deg, rgba(139,92,246,0.3) 0%, rgba(139,92,246,0.15) 100%)',
                        color: isRare ? '#fca5a5' : '#c4b5fd',
                        border: isRare ? '1px solid rgba(220,38,38,0.5)' : '1px solid rgba(139,92,246,0.4)',
                        boxShadow: isRare ? '0 0 10px rgba(220,38,38,0.2)' : 'none',
                      }}
                    >
                      {nature}
                    </span>
                  );
                })}
              </div>
            )}

            {/* Spacer */}
            <div className="flex-1" />

            {/* Power Level */}
            {hasPower && (
              <div className="text-center mt-auto pt-2">
                <div 
                  className="text-3xl font-black tracking-wide"
                  style={{
                    color: '#4ade80',
                    textShadow: '0 0 20px rgba(74,222,128,0.5), 2px 2px 4px rgba(0,0,0,0.6)',
                  }}
                >
                  {formatPowerLevel(character.powerLevel || null)}
                </div>
              </div>
            )}

            {/* Decorative compass medallion */}
            <div 
              className="absolute bottom-3 right-3 w-10 h-10 rounded-full flex items-center justify-center"
              style={{
                background: 'linear-gradient(145deg, rgba(251,191,36,0.3) 0%, rgba(207,168,100,0.2) 100%)',
                border: '1px solid rgba(251,191,36,0.4)',
                boxShadow: '0 0 15px rgba(251,191,36,0.2)',
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 text-amber-400">
                <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.5" opacity="0.6"/>
                <path d="M12 4v3M12 17v3M4 12h3M17 12h3" stroke="currentColor" strokeWidth="1.5" opacity="0.6"/>
                <path d="M12 9l1.5 3-1.5 3-1.5-3 1.5-3z" fill="currentColor"/>
              </svg>
            </div>

            {/* Gear decoration - bottom left */}
            <div className="absolute bottom-3 left-3 opacity-20">
              <svg viewBox="0 0 24 24" className="w-6 h-6 text-amber-400" fill="currentColor">
                <path d="M12 15a3 3 0 100-6 3 3 0 000 6z"/>
                <path fillRule="evenodd" d="M9.68 2.52a.75.75 0 01.7-.02l1.12.56c.32-.1.65-.18 1-.23V2a.75.75 0 011.5 0v.83c.35.05.68.13 1 .23l1.12-.56a.75.75 0 011.02.28l.75 1.3a.75.75 0 01-.17.94l-.86.72c.15.32.27.66.36 1.01l.97.28a.75.75 0 01.54.72v1.5a.75.75 0 01-.54.72l-.97.28c-.09.35-.21.69-.36 1.01l.86.72a.75.75 0 01.17.94l-.75 1.3a.75.75 0 01-1.02.28l-1.12-.56c-.32.1-.65.18-1 .23V22a.75.75 0 01-1.5 0v-.83c-.35-.05-.68-.13-1-.23l-1.12.56a.75.75 0 01-1.02-.28l-.75-1.3a.75.75 0 01.17-.94l.86-.72a5.94 5.94 0 01-.36-1.01l-.97-.28a.75.75 0 01-.54-.72v-1.5a.75.75 0 01.54-.72l.97-.28c.09-.35.21-.69.36-1.01l-.86-.72a.75.75 0 01-.17-.94l.75-1.3a.75.75 0 01.32-.26z" clipRule="evenodd" opacity="0.5"/>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CharacterCard;
