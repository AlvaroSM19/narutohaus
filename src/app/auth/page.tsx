"use client";
import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/useAuth';

export const dynamic = 'force-dynamic';

function AuthContent() {
  const router = useRouter();
  const prettyError = (code: string) => {
    switch (code) {
      case 'INVALID_CREDENTIALS': return 'Invalid credentials';
      case 'EMAIL_EXISTS': return 'Email already registered';
      case 'USERNAME_EXISTS': return 'Username already taken';
      case 'USERNAME_TOO_SHORT': return 'Username too short';
      case 'PASSWORD_TOO_SHORT': return 'Password too short';
      case 'INVALID_EMAIL': return 'Invalid email';
      case 'RATE_LIMIT': return 'Too many attempts. Please wait a moment.';
      default: return code.replace(/_/g, ' ');
    }
  };

  const { user, loading, login, register } = useAuth();
  const search = useSearchParams();
  const initialMode = (search.get('mode') === 'register') ? 'register' : 'login';
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const doLogin = async () => {
    setBusy(true); setError(null);
    try { await login(identifier, password); } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };
  const doRegister = async () => {
    setBusy(true); setError(null);
    try { await register(email, username, password); } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  // Sync mode if query changes (client navigation)
  useEffect(() => {
    const m = (search.get('mode') === 'register') ? 'register' : 'login';
    setMode(m);
  }, [search]);

  // Redirect if already authenticated
  useEffect(() => {
    if (user) {
      const t = setTimeout(() => router.replace('/'), 200);
      return () => clearTimeout(t);
    }
  }, [user, router]);

  if (loading) return <div className="p-10 text-amber-200">Loading...</div>;
  if (user) return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-black via-slate-900 to-black text-amber-100">
      <div className="text-sm text-amber-300/80 animate-pulse">Redirecting...</div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-slate-900 to-black text-amber-100 py-12 px-4">
      <div className="max-w-md mx-auto bg-slate-900/70 border border-amber-600/30 rounded-2xl p-8 shadow-xl backdrop-blur">
        <h1 className="text-3xl font-extrabold mb-6 bg-gradient-to-r from-amber-300 to-yellow-500 bg-clip-text text-transparent">{mode === 'login' ? 'Sign In' : 'Create Account'}</h1>
        <div className="space-y-5">
          {mode === 'login' ? (
            <>
              <div>
                <label className="text-xs font-semibold tracking-wide">Email or Username</label>
                <input value={identifier} onChange={e => setIdentifier(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-800 border border-amber-600/40 outline-none text-sm" />
              </div>
              <div>
                <label className="text-xs font-semibold tracking-wide">Password</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-800 border border-amber-600/40 outline-none text-sm" />
              </div>
              {error && (
                <div className="flex items-center gap-2 text-[11px] font-semibold px-3 py-2 rounded-lg bg-gradient-to-r from-red-500/15 via-red-600/10 to-rose-500/15 border border-red-500/40 text-red-300 tracking-wide shadow-inner shadow-red-900/30 animate-[fadeIn_.4s_ease]">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-400 shadow shadow-red-500/60" />
                  {prettyError(error)}
                </div>
              )}
              <button disabled={busy} onClick={doLogin} className="w-full py-2 rounded-lg bg-amber-500/80 hover:bg-amber-500 font-bold text-sm text-black shadow disabled:opacity-50">{busy ? '...' : 'Sign In'}</button>
              <div className="text-[11px] text-amber-300/70 text-center">No account? <button className="underline hover:text-amber-200" onClick={() => setMode('register')}>Create one</button></div>
            </>
          ) : (
            <>
              <div>
                <label className="text-xs font-semibold tracking-wide">Email</label>
                <input value={email} onChange={e => setEmail(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-800 border border-amber-600/40 outline-none text-sm" />
              </div>
              <div>
                <label className="text-xs font-semibold tracking-wide">Username</label>
                <input value={username} onChange={e => setUsername(e.target.value.toUpperCase())} className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-800 border border-amber-600/40 outline-none text-sm" />
              </div>
              <div>
                <label className="text-xs font-semibold tracking-wide">Password</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-800 border border-amber-600/40 outline-none text-sm" />
              </div>
              {error && (
                <div className="flex items-center gap-2 text-[11px] font-semibold px-3 py-2 rounded-lg bg-gradient-to-r from-red-500/15 via-red-600/10 to-rose-500/15 border border-red-500/40 text-red-300 tracking-wide shadow-inner shadow-red-900/30 animate-[fadeIn_.4s_ease]">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-400 shadow shadow-red-500/60" />
                  {prettyError(error)}
                </div>
              )}
              <button disabled={busy} onClick={doRegister} className="w-full py-2 rounded-lg bg-emerald-500/80 hover:bg-emerald-500 font-bold text-sm text-black shadow disabled:opacity-50">{busy ? '...' : 'Create Account'}</button>
              <div className="text-[11px] text-amber-300/70 text-center">Have an account? <button className="underline hover:text-amber-200" onClick={() => setMode('login')}>Sign in</button></div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="p-10 text-amber-200">Loading...</div>}>
      <AuthContent />
    </Suspense>
  );
}
