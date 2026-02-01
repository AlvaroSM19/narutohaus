"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { Menu, X, Gamepad2, Users, BookOpen, Trophy } from 'lucide-react';
import WallpaperSelector from './WallpaperSelector';
import dynamic from 'next/dynamic';

const AuthNav = dynamic(()=>import('./AuthNav'),{ssr:false});

export default function MobileMenu(){
  const [open,setOpen]=useState(false);
  const [mounted,setMounted]=useState(false);
  useEffect(()=>{ setMounted(true);},[]);
  // Lock body scroll when menu open
  useEffect(()=>{
    if(!mounted) return;
    if(open){
      const original = document.body.style.overflow;
      document.body.style.overflow='hidden';
      return ()=>{ document.body.style.overflow=original; };
    }
  },[open,mounted]);

  const close=()=>setOpen(false);

  return (
    <div className="md:hidden mr-2">
      <button
        aria-label={open? 'Close navigation menu':'Open navigation menu'}
        onClick={()=>setOpen(o=>!o)}
        className="inline-flex items-center justify-center rounded-md px-3 py-2 text-amber-100 hover:text-amber-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/50 transition"
      >
        {open ? <X className="w-5 h-5"/> : <Menu className="w-5 h-5"/>}
      </button>
      {mounted && createPortal(
        <>
          {/* Backdrop */}
          <div
            onClick={close}
            className={`fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 z-[1000] ${open? 'opacity-100 pointer-events-auto':'opacity-0 pointer-events-none'}`}
          />
          {/* Side drawer */}
          <aside
            className={`fixed top-0 left-0 h-full w-[78%] max-w-xs bg-[#120a06]/95 backdrop-blur-md border-r border-orange-700/40 shadow-2xl shadow-black/50 flex flex-col overflow-y-auto transition-transform duration-300 z-[1001] ${open? 'translate-x-0':'-translate-x-full'}`}
            aria-hidden={!open}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <span className="font-extrabold tracking-wide text-orange-300 text-sm">NARUTOHAUS</span>
              <button aria-label="Close menu" onClick={close} className="p-2 rounded-md hover:bg-white/10 text-orange-200"><X className="w-4 h-4"/></button>
            </div>
            <nav className="flex flex-col px-2 py-4 text-sm font-semibold tracking-wide">
              <Link href="/" onClick={close} className="flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-orange-400/10 text-orange-100">
                <Gamepad2 className="w-4 h-4 text-orange-300"/> <span>Games</span>
              </Link>
              <Link href="/characters" onClick={close} className="flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-orange-400/10 text-orange-100">
                <Users className="w-4 h-4 text-emerald-300"/> <span>Characters</span>
              </Link>
              <Link href="/logbook" onClick={close} className="flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-orange-400/10 text-orange-100">
                <BookOpen className="w-4 h-4 text-sky-300"/> <span>Logbook</span>
              </Link>
              <Link href="/leaderboard" onClick={close} className="flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-orange-400/10 text-orange-100">
                <Trophy className="w-4 h-4 text-orange-300"/> <span>Leaderboard</span>
              </Link>
              <Link href="/leaderboards" onClick={close} className="flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-orange-400/10 text-orange-100">
                <Trophy className="w-4 h-4 text-emerald-300"/> <span>High Scores</span>
              </Link>
            </nav>
            <div className="mt-auto px-4 pb-5 flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <WallpaperSelector />
                <div className="flex-1"/>
              </div>
              <div className="flex items-center justify-start"><AuthNav /></div>
              <p className="text-[10px] text-orange-300/40 font-medium leading-tight">© {new Date().getFullYear()} NarutoHaus</p>
            </div>
          </aside>
        </>,
        document.body
      )}
    </div>
  );
}
