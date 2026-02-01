"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/useAuth';

export default function AuthNav() {
  const { user, logout } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const doLogout = async () => { await logout(); setConfirming(false); };

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/auth?mode=login" className="px-3 py-1.5 rounded-lg text-xs font-bold tracking-wide bg-slate-900/40 border border-amber-500/40 text-amber-100 hover:bg-slate-800/60 transition">Login</Link>
        <Link href="/auth?mode=register" className="px-3 py-1.5 rounded-lg text-xs font-bold tracking-wide bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-black border border-amber-300/70 shadow hover:brightness-110 transition">Register</Link>
      </div>
    );
  }
  return (
    <div className="relative">
      {!confirming ? (
        <div className="flex items-center gap-2">
          <span className="hidden lg:inline text-[11px] font-semibold tracking-wide text-amber-100/80">{user.username.toUpperCase()}</span>
          <button onClick={()=>setConfirming(true)} className="px-3 py-1.5 rounded-lg text-xs font-bold tracking-wide bg-red-600/70 hover:bg-red-600 text-white border border-red-400/60 shadow transition">Logout</button>
        </div>
      ) : (
        <div className="flex items-center gap-2 bg-slate-900/70 border border-amber-500/40 rounded-lg px-2 py-1">
          <span className="text-[10px] font-semibold text-amber-200/80">Confirm?</span>
          <button onClick={doLogout} className="px-2 py-1 rounded bg-red-600 text-[10px] font-bold text-white hover:bg-red-500">Yes</button>
          <button onClick={()=>setConfirming(false)} className="px-2 py-1 rounded bg-slate-700 text-[10px] font-bold text-amber-200 hover:bg-slate-600">No</button>
        </div>
      )}
    </div>
  );
}
