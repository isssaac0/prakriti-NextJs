'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { useStore } from '../store';
import { useI18n } from '../i18n';
import { Words } from '../components/ui';

const ROLES = [
  { id: 'customer', e: '🛍️', en: 'Customer', hi: 'ग्राहक', d: { en: 'Browse, order, subscribe, track and earn rewards.', hi: 'ब्राउज़, ऑर्डर, सब्सक्राइब, ट्रैक और रिवॉर्ड कमाएँ।' } },
  { id: 'seller', e: '🏪', en: 'Seller', hi: 'विक्रेता', d: { en: 'Manage listings, inventory, orders and ratings.', hi: 'लिस्टिंग, इन्वेंटरी, ऑर्डर और रेटिंग संभालें।' } },
  { id: 'farmer', e: '🧑‍🌾', en: 'Farmer', hi: 'किसान', d: { en: 'List harvests, meet buyers and monitor orders.', hi: 'फ़सल सूचीबद्ध करें, ख़रीदारों से जुड़ें।' } },
];

export default function Auth() {
  const { t, lang, L } = useI18n(); const router = useRouter(); const sp = useSearchParams(); const next = sp.get('next') || '/dashboard';
  const { login, register, demoLogin, notify, user, config } = useStore(); const [role, setRole] = useState('customer'); const [mode, setMode] = useState('in');
  const [f, setF] = useState({ name: '', email: '', pass: '' }); const [err, setErr] = useState({}); const [busy, setBusy] = useState(false); const [created, setCreated] = useState(null);
  const done = (res) => { setBusy(false); if (!res.ok) return; notify(res.user.status === 'pending' ? t('Account created — an admin must approve it before you can list products') : t('Welcome to Prakriti!')); router.push(next); };
  const demo = async (r) => { setBusy(true); done(await demoLogin(r)); };
  const submit = async (e) => {
    e.preventDefault(); const er = {};
    if (mode === 'up' && f.name.trim().length < 2) er.name = 'Enter your name'; if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = 'Enter a valid email'; if (f.pass.length < 8 || !/\d/.test(f.pass) || !/[A-Za-z]/.test(f.pass)) er.pass = 'Minimum 8 characters with a letter and a number';
    setErr(er); if (Object.keys(er).length) return;
    setBusy(true);
    if (mode === 'up') {
      const res = await register({ name: f.name.trim(), email: f.email, password: f.pass, role, city: 'Jalandhar' }); setBusy(false);
      if (res.ok) { setCreated(res.user.status === 'pending' ? t('Account created successfully. An admin must approve it before you can list products. You can sign in now.') : t('Account created successfully. Please sign in to continue.')); setMode('in'); setF({ name: '', email: f.email, pass: '' }); }
      return;
    }
    done(await login({ email: f.email, password: f.pass }));
  };
  return (
    <div className="page wrap auth">
      <div className="auth-left"><p className="eyebrow">{t('Welcome')}</p><Words as="h1" className="h1" text={t('One platform. Four roles.')} /><p className="lead">{mode === 'up' ? t('Choose how you will use Prakriti, then create your account.') : t('Sign in with your email and password — we recognise your account type automatically.')}</p>
        {mode === 'up' && <div className="role-grid">{ROLES.map((r) => (
          <motion.button key={r.id} whileHover={{ y: -4 }} className={`role ${role === r.id ? 'on' : ''}`} onClick={() => setRole(r.id)} data-cursor="hover"><span>{r.e}</span><b>{L(r)}</b><small>{r.d[lang]}</small></motion.button>))}</div>}
        {config.demo && mode === 'in' && <div className="row-btns" style={{ marginTop: 20, flexWrap: 'wrap' }}>{ROLES.map((r) => <button key={r.id} className="btn btn-sun" onClick={() => demo(r.id)} disabled={busy} data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">⚡ {t('Demo')} {L(r)}</span></button>)}</div>}
        {user && <p className="muted small">{t('Signed in as')} {user.name}</p>}
      </div>
      <form className="auth-card" onSubmit={submit} noValidate>
        {created && mode === 'in' && <p className="muted" role="status" style={{ background: '#E4F3DA', color: '#1D5A2E', padding: '10px 14px', borderRadius: 12, fontWeight: 600 }}>✅ {created}</p>}
        <div className="seg"><button type="button" className={mode === 'in' ? 'on' : ''} onClick={() => { setMode('in'); setCreated(null); }}>{t('Sign in')}</button><button type="button" className={mode === 'up' ? 'on' : ''} onClick={() => { setMode('up'); setCreated(null); }}>{t('Create account')}</button></div>
        {mode === 'up' && <p className="mono">{t('Creating account as')}: <b>{L(ROLES.find((r) => r.id === role))}</b></p>}
        {mode === 'up' && <label className={err.name ? 'err' : ''}>{t('Full name')}<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Aarav Sharma" />{err.name && <em>{t(err.name)}</em>}</label>}
        <label className={err.email ? 'err' : ''}>{t('Email')}<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="you@example.in" />{err.email && <em>{t(err.email)}</em>}</label>
        <label className={err.pass ? 'err' : ''}>{t('Password')}<input type="password" value={f.pass} onChange={(e) => setF({ ...f, pass: e.target.value })} placeholder="••••••" />{err.pass && <em>{t(err.pass)}</em>}</label>
        <button className="btn btn-dark wide" type="submit" disabled={busy} data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">{mode === 'in' ? t('Sign in') : t('Create account')} →</span></button>
        <small className="muted">{config.demo ? t('Development build — demo accounts use the password Demo@1234.') : t('Your password is hashed on our servers.')}</small>
      </form>
    </div>
  );
}
