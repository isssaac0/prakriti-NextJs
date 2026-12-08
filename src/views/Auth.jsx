'use client';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from '../router';
import { motion } from 'framer-motion';
import { useStore } from '../store';
import { useI18n } from '../i18n';
import { Words } from '../components/ui';
import LocationPicker from '../components/LocationPicker';
import { CITIES, STATES } from '../data/catalog';

const ROLES = [
  { id: 'customer', e: '🛍️', en: 'Customer', hi: 'ग्राहक', d: { en: 'Browse, order, subscribe, track and earn rewards.', hi: 'ब्राउज़, ऑर्डर, सब्सक्राइब, ट्रैक और रिवॉर्ड कमाएँ।' } },
  { id: 'seller', e: '🏪', en: 'Seller', hi: 'विक्रेता', d: { en: 'Manage listings, inventory, orders and ratings.', hi: 'लिस्टिंग, इन्वेंटरी, ऑर्डर और रेटिंग संभालें।' } },
  { id: 'farmer', e: '🧑‍🌾', en: 'Farmer', hi: 'किसान', d: { en: 'List harvests, meet buyers and monitor orders.', hi: 'फ़सल सूचीबद्ध करें, ख़रीदारों से जुड़ें।' } },
];

const YEAR = new Date().getFullYear();
const INIT = {
  name: '', owner: '', email: '', pass: '', phone: '',
  city: 'Jalandhar', state: 'Punjab', village: '', acres: '', crops: '', since: String(YEAR), bio: '',
};

export default function Auth() {
  const { t, lang, L } = useI18n(); const nav = useNavigate(); const [sp] = useSearchParams(); const next = sp.get('next') || '/dashboard';
  const { login, register, sendOtp, notify, user } = useStore();
  const [role, setRole] = useState('customer'); const [mode, setMode] = useState('in');
  const [f, setF] = useState(INIT); const [err, setErr] = useState({}); const [busy, setBusy] = useState(false); const [created, setCreated] = useState(null);
  const [otpStep, setOtpStep] = useState(false); const [otp, setOtp] = useState(''); const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const id = setTimeout(() => setResendIn((n) => Math.max(0, n - 1)), 1000);
    return () => clearTimeout(id);
  }, [resendIn]);

  const done = (res) => { setBusy(false); if (!res.ok) return; notify(res.user.status === 'pending' ? t('Account created — an admin must approve it before you can list products') : t('Welcome to Prakriti!')); nav(next); };
  const onCity = (c) => { const st = CITIES.find((x) => x[0] === c)?.[1]; setF((p) => ({ ...p, city: c, state: st || p.state })); };

  const dispatchOtp = async () => {
    const res = await sendOtp({ name: f.name.trim(), email: f.email.trim(), role });
    if (res?.ok === false) return false;
    setOtpStep(true);
    setResendIn(45);
    notify(t('6-digit verification code sent to your email'));
    return true;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (mode === 'up' && otpStep) {
      if (!/^\d{6}$/.test(otp.trim())) { setErr({ otp: 'Enter the 6-digit code sent to your email' }); return; }
      setErr({}); setBusy(true);
      const payload = {
        name: f.name.trim(), email: f.email.trim(), password: f.pass, role, otp: otp.trim(),
        city: f.city.trim(), state: f.state, phone: f.phone.trim() || undefined,
      };
      if (role === 'farmer') {
        Object.assign(payload, {
          village: f.village.trim(),
          acres: Number(f.acres),
          crops: f.crops.trim(),
          since: Number(f.since) || YEAR,
          bio: f.bio.trim() || undefined,
        });
      } else if (role === 'seller') {
        Object.assign(payload, {
          owner: f.owner.trim(),
          bio: f.bio.trim() || undefined,
        });
      }
      let res;
      try { res = await register(payload); } finally { setBusy(false); }
      if (res?.ok) {
        setCreated(res.user.status === 'pending'
          ? t('Email verified & account created. An admin must approve it before you can list products. You can sign in now.')
          : t('Email verified & account created. Please sign in to continue.'));
        setOtpStep(false); setOtp(''); setMode('in'); setErr({}); setF({ ...INIT, email: f.email });
      }
      return;
    }

    const er = {};
    if (mode === 'up' && f.name.trim().length < 2) er.name = role === 'seller' ? 'Enter your store or collective name' : 'Enter your full name';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = 'Enter a valid email';
    if (f.pass.length < 8 || !/\d/.test(f.pass) || !/[A-Za-z]/.test(f.pass)) er.pass = 'Minimum 8 characters with a letter and a number';
    if (mode === 'up') {
      if (f.phone && !/^[6-9]\d{9}$/.test(f.phone.trim())) er.phone = 'Enter a valid 10-digit Indian mobile number';
      if (role === 'farmer') {
        if (!/^[6-9]\d{9}$/.test(f.phone.trim())) er.phone = 'Enter a valid 10-digit Indian mobile number';
        if (f.village.trim().length < 2) er.village = 'Enter your village, town or tehsil';
        if (f.city.trim().length < 2) er.city = 'Enter your district or nearest city';
        if (!f.state) er.state = 'Select your state';
        if (!(Number(f.acres) >= 1)) er.acres = 'Enter farm size in acres (min 1)';
        if (f.crops.trim().length < 2) er.crops = 'Enter your primary organic crops';
      } else if (role === 'seller') {
        if (!/^[6-9]\d{9}$/.test(f.phone.trim())) er.phone = 'Enter a valid 10-digit Indian mobile number';
        if (f.owner.trim().length < 2) er.owner = 'Enter the owner or contact name';
        if (f.city.trim().length < 2) er.city = 'Enter your city';
      }
    }
    setErr(er); if (Object.keys(er).length) return;
    setBusy(true);
    try {
      if (mode === 'up') { await dispatchOtp(); return; }
      done(await login({ email: f.email, password: f.pass }));
    } finally {
      setBusy(false);
    }
  };

  const fld = (k, label, props = {}) => (
    <label className={err[k] ? 'err' : ''}>
      {t(label)}
      <input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...props} />
      {err[k] && <em>{t(err[k])}</em>}
    </label>
  );

  return (
    <div className="page wrap auth">
      <div className="auth-left"><p className="eyebrow">{t('Welcome')}</p><Words as="h1" className="h1" text={t('From soil to kitchen, together.')} /><p className="lead">{mode === 'up' ? t('Choose how you join Prakriti — shop fresh harvests, sell organic produce, or partner as a farmer.') : t('Sign in with your email and password to access your Prakriti account.')}</p>
        {mode === 'up' && <div className="role-grid">{ROLES.map((r) => (
          <motion.button type="button" key={r.id} whileHover={{ y: -4 }} className={`role ${role === r.id ? 'on' : ''}`} onClick={() => { setRole(r.id); setOtpStep(false); setOtp(''); setErr({}); }} data-cursor="hover"><span>{r.e}</span><b>{L(r)}</b><small>{r.d[lang]}</small></motion.button>))}</div>}
        {user && <p className="muted small">{t('Signed in as')} {user.name}</p>}
      </div>
      <form className="auth-card" onSubmit={submit} noValidate>
        {created && mode === 'in' && <p className="muted" role="status" style={{ background: '#E4F3DA', color: '#1D5A2E', padding: '10px 14px', borderRadius: 12, fontWeight: 600 }}>✅ {created}</p>}
        <div className="seg"><button type="button" className={mode === 'in' ? 'on' : ''} onClick={() => { setMode('in'); setOtpStep(false); setOtp(''); setCreated(null); setErr({}); }}>{t('Sign in')}</button><button type="button" className={mode === 'up' ? 'on' : ''} onClick={() => { setMode('up'); setOtpStep(false); setOtp(''); setCreated(null); setErr({}); }}>{t('Create account')}</button></div>
        {mode === 'up' && <p className="mono">{t('Creating account as')}: <b>{L(ROLES.find((r) => r.id === role))}</b></p>}

        {mode === 'up' && otpStep ? (
          <div style={{ display: 'grid', gap: 14 }}>
            <div style={{ padding: '14px 16px', borderRadius: 14, background: 'rgba(183, 205, 160, 0.28)', border: '1px solid var(--line)' }}>
              <b>📩 {t('Verify your email')}</b>
              <p className="muted small" style={{ marginTop: 4 }}>{t('Enter the 6-digit verification code sent to')} <b>{f.email}</b></p>
            </div>
            <label className={err.otp ? 'err' : ''}>
              {t('6-digit OTP')}
              <input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" maxLength={6} autoFocus placeholder="••••••" style={{ letterSpacing: '0.35em', fontSize: '1.25rem', fontWeight: 700, textAlign: 'center' }} />
              {err.otp && <em>{t(err.otp)}</em>}
            </label>
            <button className="btn btn-dark wide" type="submit" disabled={busy} data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">{busy ? t('Verifying…') : t('Verify & Create Account')} →</span></button>
            <div className="row-btns" style={{ justifyContent: 'space-between' }}>
              <button type="button" className="link" disabled={busy} onClick={() => { setOtpStep(false); setOtp(''); setErr({}); }}>← {t('Edit details')}</button>
              <button type="button" className="link" disabled={busy || resendIn > 0} onClick={async () => { setBusy(true); await dispatchOtp(); setBusy(false); }}>
                {resendIn > 0 ? `${t('Resend code in')} ${resendIn}s` : t('Resend OTP')}
              </button>
            </div>
          </div>
        ) : (<>
          {mode === 'up' && role === 'customer' && <>
          {fld('name', 'Full name', { placeholder: 'Aarav Sharma' })}
          <LocationPicker label={t('Pick city on map')} onSelect={(loc) => setF((p) => ({ ...p, city: loc.city || p.city, state: loc.state || p.state }))} />
          <div className="row2">
            <label>{t('City / Town')}<input list="in-cities-auth" value={f.city} onChange={(e) => onCity(e.target.value)} placeholder="e.g. Jalandhar, Kochi, Shillong" /></label>
            {fld('phone', 'Mobile number (optional)', { inputMode: 'numeric', maxLength: 10, placeholder: '9876543210' })}
          </div>
          <datalist id="in-cities-auth">{CITIES.map(([c]) => <option key={c} value={c} />)}</datalist>
        </>}

        {mode === 'up' && role === 'farmer' && <>
          {fld('name', 'Farmer / Farm name', { placeholder: 'e.g. Gurmeet Singh' })}
          {fld('phone', 'Mobile number', { inputMode: 'numeric', maxLength: 10, placeholder: '9876543210' })}
          <p className="mono" style={{ marginTop: 4 }}>{t('Farm location')}</p>
          <LocationPicker label={t('Pick farm location on map')} onSelect={(loc) => setF((p) => ({ ...p, village: loc.village || p.village, city: loc.city || p.city, state: loc.state || p.state }))} />
          <div className="row2">
            {fld('village', 'Village / Town / Tehsil', { placeholder: 'e.g. Phagwara' })}
            {fld('city', 'District / City', { placeholder: 'e.g. Kapurthala' })}
          </div>
          <label className={err.state ? 'err' : ''}>{t('State / UT')}
            <select value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })}>{STATES.map((s) => <option key={s}>{s}</option>)}</select>
            {err.state && <em>{t(err.state)}</em>}
          </label>
          <p className="mono" style={{ marginTop: 4 }}>{t('Farm & harvest details')}</p>
          <div className="row2">
            {fld('acres', 'Farm size (acres)', { type: 'number', min: 1, placeholder: 'e.g. 12' })}
            {fld('since', 'Organic since (year)', { type: 'number', min: 1950, max: YEAR, placeholder: String(YEAR) })}
          </div>
          {fld('crops', 'Primary organic crops', { placeholder: 'e.g. Wheat, Basmati Rice, Turmeric' })}
          <label>{t('About your farm (optional)')}
            <textarea rows="2" value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} placeholder={t('Tell buyers about your soil, natural methods, or family farm…')} />
          </label>
        </>}

        {mode === 'up' && role === 'seller' && <>
          {fld('name', 'Store / Collective name', { placeholder: 'e.g. Kheti Naturals' })}
          <div className="row2">
            {fld('owner', 'Owner / Contact name', { placeholder: 'e.g. Harpreet Kaur' })}
            {fld('phone', 'Mobile number', { inputMode: 'numeric', maxLength: 10, placeholder: '9876543210' })}
          </div>
          <LocationPicker label={t('Pick store location on map')} onSelect={(loc) => setF((p) => ({ ...p, city: loc.city || p.city, state: loc.state || p.state }))} />
          <div className="row2">
            {fld('city', 'City / Town', { placeholder: 'e.g. Jalandhar' })}
            <label>{t('State / UT')}<select value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })}>{STATES.map((s) => <option key={s}>{s}</option>)}</select></label>
          </div>
          <label>{t('About your store (optional)')}
            <textarea rows="2" value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} placeholder={t('Describe your produce, sourcing, and organic standards…')} />
          </label>
        </>}

          {fld('email', 'Email', { type: 'email', placeholder: 'you@example.in' })}
          {fld('pass', 'Password', { type: 'password', placeholder: '••••••' })}
          <button className="btn btn-dark wide" type="submit" disabled={busy} data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">{busy ? t('Please wait…') : (mode === 'in' ? t('Sign in') : t('Send verification code'))} →</span></button>
        </>)}
        <small className="muted">{t('Your password is encrypted and securely hashed on our servers.')}</small>
      </form>
    </div>
  );
}
