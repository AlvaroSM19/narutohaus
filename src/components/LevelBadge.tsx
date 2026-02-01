"use client";
import React, { useEffect, useState, useCallback } from 'react';

type XpSummary = {
  level: number;
  xpTotal: number;
  toNext: number;
  progress: number; // 0..1
  today?: { total: number; perGame?: Record<string, number> };
};

const fetchSummary = async (): Promise<XpSummary | null> => {
  try {
    const r = await fetch('/api/xp', { credentials: 'include' });
    if (!r.ok) return null;
    const j = await r.json();
    return j?.data || null;
  } catch {
    return null;
  }
};

export default function LevelBadge() {
  const [sum, setSum] = useState<XpSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const s = await fetchSummary();
    setSum(s);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    // react instantly to auth changes: when authUser is removed, hide badge
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'authUser' && e.newValue === null) {
        setSum(null);
        setLoading(false);
      }
      if (e.key === 'authUser' && e.newValue) {
        // user logged in elsewhere; refresh
        load();
      }
    };
    window.addEventListener('storage', onStorage);
    const onFocus = () => load();
    const onUpdated = () => load();
    const onAuthChanged = () => {
      // On logout, auth store clears localStorage and dispatches event; hide badge instantly
      try { const raw = localStorage.getItem('authUser'); if (!raw) { setSum(null); setLoading(false); return; } } catch {}
      load();
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener('xp:updated', onUpdated as any);
    window.addEventListener('auth:changed', onAuthChanged as any);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('xp:updated', onUpdated as any);
      window.removeEventListener('auth:changed', onAuthChanged as any);
    };
  }, [load]);

  if (loading) {
    return (
      <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-900/30 text-amber-100/70 text-xs animate-pulse">
        <div className="w-6 h-6 rounded-full bg-amber-800/40" />
        <div className="w-20 h-2 rounded bg-amber-800/40" />
      </div>
    );
  }

  if (!sum) return null; // not logged in or failed

  const pct = Math.max(0, Math.min(100, Math.round((sum.progress || 0) * 100)));

  return (
    <div className="hidden md:flex items-center gap-3 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-600/20 to-yellow-500/20 border border-amber-400/30 shadow-sm">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-full bg-amber-500/30 border border-amber-300/50 flex items-center justify-center text-[11px] font-extrabold text-amber-100">
          {sum.level}
        </div>
        <div className="text-[11px] font-extrabold tracking-wide text-amber-100/90">LEVEL</div>
      </div>
      <div className="w-28 h-2 rounded bg-amber-900/30 overflow-hidden">
        <div className="h-full bg-gradient-to-r from-emerald-400 to-emerald-600" style={{ width: `${pct}%` }} />
      </div>
      <div className="text-[10px] font-bold text-emerald-300/90">{pct}%</div>
    </div>
  );
}
