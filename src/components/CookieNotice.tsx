"use client";
import { useEffect, useState } from 'react';

/* Minimal cookie / local storage notice.
   Only informs about essential session cookie (sid) used for authentication.
   No tracking / analytics; therefore consent banner not strictly required under EU law,
   but we show an informational dismissible bar. */
export default function CookieNotice(){
  const [open,setOpen]=useState(false);
  useEffect(()=>{ try{ if(!localStorage.getItem('ah_cookie_notice_v1')) setOpen(true);}catch{} },[]);
  const dismiss=()=>{ try{ localStorage.setItem('ah_cookie_notice_v1','1'); }catch{}; setOpen(false); };
  if(!open) return null;
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] w-[95%] max-w-3xl">
      <div className="relative overflow-hidden rounded-2xl border border-amber-600/40 bg-gradient-to-br from-[#141414]/90 via-[#1d1d1f]/90 to-[#101418]/90 backdrop-blur-md shadow-lg shadow-black/40 px-5 py-4 flex flex-col gap-3 ring-1 ring-amber-500/10">
        <div className="flex items-start gap-4">
          <div className="mt-0.5 text-amber-300/90">🍪</div>
          <div className="text-[13px] leading-relaxed text-amber-200/85 font-medium">
            Usamos una cookie esencial de sesión para mantener tu cuenta activa. No usamos cookies de tracking ni analytics.
            Al continuar navegando aceptas el uso de esta cookie estrictamente necesaria. Consulta <a href="/privacy" className="underline decoration-amber-400/60 hover:text-amber-100">Privacy</a> para más info.
          </div>
        </div>
        <div className="flex items-center justify-end gap-3">
          <button onClick={dismiss} className="px-4 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-emerald-500 via-emerald-600 to-emerald-700 text-black shadow shadow-black/50 hover:brightness-110">Entendido</button>
        </div>
        <div className="absolute inset-0 pointer-events-none opacity-25 bg-[radial-gradient(circle_at_20%_15%,rgba(255,200,100,0.25),transparent_60%)]" />
      </div>
    </div>
  );
}
