'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore, inr } from '../store';
import { useI18n } from '../i18n';
import { AnimatePresence } from 'framer-motion';
import { Words, useReveals } from '../components/ui';

const ITEMS = ['milk', 'curd', 'bread', 'eggs', 'basket', 'atta', 'paneer', 'banana'];
const DURS = [{ m: 1, off: 8 }, { m: 3, off: 12 }, { m: 6, off: 15 }];
const FREQ = [{ id: 'daily', en: 'Daily', hi: 'रोज़', n: 30 }, { id: 'alt', en: 'Alternate days', hi: 'एक दिन छोड़कर', n: 15 }, { id: 'weekly', en: 'Weekly', hi: 'साप्ताहिक', n: 4 }];

export function subPrice(items, products, dur, freq) {
  const per = items.reduce((a, it) => a + (products.find((p) => p.id === it.pid)?.price || 0) * it.qty, 0);
  const deliveries = freq.n * dur.m; const reg = per * deliveries; const total = Math.round(reg * (1 - dur.off / 100));
  return { per, deliveries, reg, total, save: reg - total };
}

export default function Subscribe() {
  const { t, lang } = useI18n(); const router = useRouter(); const root = useRef();
  const { products, user, addSub, subs, setSubStatus, notify } = useStore();
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState({ milk: 1, bread: 1 }); const [dur, setDur] = useState(DURS[0]); const [freq, setFreq] = useState(FREQ[0]);
  useReveals(root, [lang]);
  const items = Object.entries(sel).filter(([, q]) => q > 0).map(([pid, qty]) => ({ pid, qty }));
  const calc = subPrice(items, products, dur, freq); const mine = subs.filter((s) => s.userId === user?.id);
  const set = (pid, d) => setSel((s) => ({ ...s, [pid]: Math.max(0, (s[pid] || 0) + d) }));
  const start = async () => {
    if (!user) return router.push('/auth?next=/subscribe'); if (!items.length) return notify(t('Pick at least one item'), 'err'); if (busy) return;
    setBusy(true); const r = await addSub({ items, durM: dur.m, freq: freq.id }); setBusy(false); // server prices the plan; Razorpay authorises the first instalment
    if (r.ok) notify(t('Subscription started — first instalment paid!')); else if (r.error) notify(r.error, 'err');
  };
  const plan = { items: items.map((i) => { const p = products.find((x) => x.id === i.pid); return { emoji: p?.emoji, name: p?.en, qty: i.qty }; }), freqLabel: lang === 'hi' ? freq.hi : freq.en, durM: dur.m, total: calc.total, deliveries: calc.deliveries };
  return (
    <div ref={root} className="page wrap">
      <header className="page-head"><p className="eyebrow">{t('Subscription basket')}</p><Words as="h1" className="h1" text={t('Never run out of the good stuff.')} /><p className="lead" data-reveal>{t('Milk, bread, vegetables and essentials on repeat — at up to 15% less. Pause or cancel anytime.')}</p></header>
      <div className="sub-grid">
        <section data-reveal>
          <h3 className="h3">1 · {t('Choose your essentials')}</h3>
          <div className="sub-items">{ITEMS.map((id) => { const p = products.find((x) => x.id === id); if (!p) return null; const q = sel[id] || 0; return (
            <div key={id} className={`sub-item ${q ? 'on' : ''}`}><span className="si-emoji">{p.emoji}</span><div><b>{lang === 'hi' ? p.hi : p.en}</b><small>{inr(p.price)} / {p.unit}</small></div>
              <div className="qty"><button onClick={() => set(id, -1)}>−</button><span>{q}</span><button onClick={() => set(id, 1)}>+</button></div></div>); })}</div>
          <h3 className="h3">2 · {t('How often?')}</h3>
          <div className="seg">{FREQ.map((f) => <button key={f.id} className={freq.id === f.id ? 'on' : ''} onClick={() => setFreq(f)} data-cursor="hover">{lang === 'hi' ? f.hi : f.en}</button>)}</div>
          <h3 className="h3">3 · {t('For how long?')}</h3>
          <div className="seg">{DURS.map((d) => <button key={d.m} className={dur.m === d.m ? 'on' : ''} onClick={() => setDur(d)} data-cursor="hover">{d.m} {d.m === 1 ? t('month') : t('months')}<small>{t('Save {n}%', { n: d.off })}</small></button>)}</div>
        </section>
        <aside className="sub-sum" data-reveal>
          <h3 className="h3">{t('Your plan')}</h3>
          <div className="sum"><span>{t('Per delivery')}</span><b>{inr(calc.per)}</b></div>
          <div className="sum"><span>{t('Deliveries')}</span><b>{calc.deliveries}</b></div>
          <div className="sum"><span>{t('Regular price')}</span><b><s>{inr(calc.reg)}</s></b></div>
          <div className="sum good"><span>{t('You save')} ({dur.off}%)</span><b>−{inr(calc.save)}</b></div>
          <div className="sum total"><span>{t('Plan total')}</span><b>{inr(calc.total)}</b></div>
          <button className="btn btn-sun wide" onClick={start} data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">{busy ? t('Processing…') : t('Pay first instalment & start')} →</span></button>
          <small className="muted">{t('Billed monthly. You pay the first instalment now through Razorpay and approve each later instalment from this page.')}</small>
        </aside>
      </div>
      {mine.length > 0 && <section className="my-subs"><h3 className="h3" data-reveal>{t('Your subscriptions')}</h3>
        {mine.map((s) => <div className="sub-row" key={s.id} data-reveal><div><b>{s.id}</b><span className="muted"> · {s.items.map((i) => { const p = products.find((x) => x.id === i.pid); return `${p?.emoji}×${i.qty}`; }).join(' ')} · {s.durM} {t('mo')} · {FREQ.find((f) => f.id === s.freq)[lang === 'hi' ? 'hi' : 'en']}</span>{s.mandate && <> <span className="mandate-chip" title={s.mandate.ref}>{s.mandate.revoked ? t('Mandate revoked') : `${s.mandate.type} · ${s.mandate.label}`}</span></>}</div>
          <span className={`chip ${s.status === 'active' ? 'ok' : s.status === 'paused' ? 'warn' : 'bad'}`}>{t(s.status)}</span>
          <div className="row-btns">{s.status === 'active' && <button className="btn-sm" onClick={() => setSubStatus(s.id, 'paused')}>{t('Pause')}</button>}{s.status === 'paused' && <button className="btn-sm" onClick={() => setSubStatus(s.id, 'active')}>{t('Resume')}</button>}{s.status !== 'cancelled' && <button className="btn-sm danger" onClick={() => setSubStatus(s.id, 'cancelled')}>{t('Cancel')}</button>}</div></div>)}
        <Link href="/dashboard" className="link">{t('Manage in dashboard')} →</Link></section>}
    </div>
  );
}
