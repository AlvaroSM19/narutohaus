"use client";

import React from 'react';

interface GameOverScreenProps {
  finalScore: number;
  bestStreak: number;
  onPlayAgain: () => void;
  onGoHome: () => void;
  backgroundImageUrl?: string; // optional custom background
}

export default function GameOverScreen({ finalScore, bestStreak, onPlayAgain, onGoHome, backgroundImageUrl = '/gameover/onepiece-gameover.webp' }: GameOverScreenProps) {
  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4">
      <div
        className="relative w-full rounded-2xl overflow-hidden shadow-2xl border border-amber-700/50"
        style={{
          backgroundImage: `url(${backgroundImageUrl})`,
          // Show full image without cropping
          backgroundSize: 'contain',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          backgroundColor: '#000',
          // Keep a stable aspect ratio so the full image fits nicely
          aspectRatio: '16 / 9',
          // Compact, proportional sizing (smaller so text feels less dominant)
          width: 'min(90vw, 700px)',
          minHeight: 240,
        }}
        aria-label="Game Over"
      >
        {/* subtle overlay for readability without hiding the image */}
        <div className="absolute inset-0 bg-black/25" />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/50 via-black/15 to-transparent" />

        {/* Content anchored to the bottom for better composition over the image */}
        <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-6 md:pb-8 text-center text-white">
          <div className="mx-auto w-full max-w-md">
            <h2 className="text-xl md:text-2xl font-serif font-extrabold tracking-wide drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] mb-2.5 md:mb-3">
              GAME OVER
            </h2>

            <div className="space-y-1 md:space-y-1.5 mb-3.5 md:mb-4">
              <p className="text-xs md:text-sm font-serif drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] text-white/95">
                Final Score: <span className="font-bold">{finalScore}</span>
              </p>
              <p className="text-xs md:text-sm font-serif drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] text-white/95">
                Best Streak: <span className="font-bold">{bestStreak}</span>
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 md:gap-3.5">
              <button
                onClick={onPlayAgain}
                className="min-w-[8.5rem] px-3.5 md:px-4.5 py-2 md:py-2.5 rounded-lg bg-gradient-to-b from-amber-600 to-amber-700 text-amber-50 font-serif font-semibold text-sm border border-amber-900/60 shadow-lg shadow-black/40 hover:scale-[1.02] active:scale-[0.98] transition-transform"
              >
                Play Again
              </button>
              <button
                onClick={onGoHome}
                className="min-w-[8.5rem] px-3.5 md:px-4.5 py-2 md:py-2.5 rounded-lg bg-gradient-to-b from-stone-700 to-stone-800 text-stone-100 font-serif font-semibold text-sm border border-stone-900/60 shadow-lg shadow-black/40 hover:scale-[1.02] active:scale-[0.98] transition-transform"
              >
                Go Home
              </button>
            </div>
          </div>
        </div>

        {/* subtle parchment vignette */}
        <div className="pointer-events-none absolute inset-0 ring-1 ring-amber-900/30 rounded-2xl" />
      </div>
    </div>
  );
}
