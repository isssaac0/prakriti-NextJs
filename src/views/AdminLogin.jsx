'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '../store';

// Staff-only sign-in. Not linked from the public site; admin accounts can never be self-registered.
export default function AdminLogin() {
  const router = useRouter(); const { login, demoLogin, user, hydrated, config, logout } = useStore();
  const [f, setF] = useState({ email: '', pass: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (hydrated && user?.role === 'admin') router.replace('/dashboard'); }, [hydrated, user, router]);
  if (hydrated && user?.role === 'admin') return null;
  const go = async (p) => { setBusy(true); setErr(''); const r = await p; setBusy(false); if (r.ok) router.push('/dashboard'); else setErr(r.error || 'Incorrect email or password'); };
  const submit = (e) => { e.preventDefault(); if (!/^\S+@\S+\.\S+$/.test(f.email) || !f.pass) return setErr('Enter your admin email and password'); go(login({ email: f.email, password: f.pass, role: 'admin' })); };
  return (
    <div className="page wrap auth justify-center">
      <form className="auth-card" onSubmit={submit} noValidate>
        <p className="eyebrow">Staff only</p><h1 className="h2">🛡️ Admin sign in</h1>
        {user && <p className="muted small">You're signed in as {user.name} ({user.role}). <button type="button" className="link" onClick={logout}>Sign out</button> to use an admin account.</p>}
        <label className={err ? 'err' : ''}>Email<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="admin@prakriti.in" autoComplete="username" /></label>
        <label className={err ? 'err' : ''}>Password<input type="password" value={f.pass} onChange={(e) => setF({ ...f, pass: e.target.value })} placeholder="••••••••" autoComplete="current-password" />{err && <em>{err}</em>}</label>
        <button className="btn btn-dark wide" type="submit" disabled={busy}><span className="btn-fill" /><span className="btn-txt">Sign in →</span></button>
        {config.demo && <button type="button" className="btn btn-sun wide" disabled={busy} onClick={() => go(demoLogin('admin'))}><span className="btn-fill" /><span className="btn-txt">⚡ Demo admin login</span></button>}
      </form>
    </div>
  );
}
