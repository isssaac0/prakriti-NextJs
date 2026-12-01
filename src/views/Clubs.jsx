'use client';

import { useEffect, useRef, useState } from 'react';
import { shallow } from 'zustand/shallow';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore, inr, useNow, isLive, vaultOf } from '../store';
import { useI18n } from '../i18n';
import { Words, Confetti, useReveals } from '../components/ui';
import { CAT_STYLE } from '../data/catalog';

const fmtDate = (ts) => new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtLeft = (ms) => { const m = Math.max(0, Math.floor(ms / 60000)); const d = Math.floor(m / 1440); const h = Math.floor((m % 1440) / 60); return d ? `${d}d ${h}h` : h ? `${h}h ${m % 60}m` : `${m}m`; };

/* simulated refund request: confirm → processing → reference number */
function RefundModal({ m, club, onClose, onRefund }) {
  const { t } = useI18n(); const [phase, setPhase] = useState('confirm'); const [res, setRes] = useState(null); const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const fromVault = m.status === 'credited';
  const go = () => { setPhase('processing'); timer.current = setTimeout(async () => { const r = await onRefund(m.id); setRes(r); setPhase(r.ok ? 'done' : 'error'); }, 600); };
  return (
    <motion.div className="pay-scrim" data-lenis-prevent initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => phase !== 'processing' && onClose()}>
      <motion.div className="modal" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} onClick={(e) => e.stopPropagation()}>
        {phase === 'confirm' && <>
          <h3 className="h3">{t('Request a refund')}</h3>
          <p>{club.title.en}</p>
          <div className="sum"><span>{t('Refund amount')}</span><b>{inr(m.amount)}</b></div>
          <div className="sum"><span>{t('Refund to')}</span><b>{m.method}{m.txn ? ` · ${m.txn.slice(0, 12)}…` : ''}</b></div>
          <p className="muted small">{fromVault ? t('This removes the credit from your Vault and sends the money back to your original payment method (3–5 working days).') : t('You will leave the club and the money goes back to your original payment method (3–5 working days).')}</p>
          <div className="row-btns"><button className="btn btn-dark" onClick={go}><span className="btn-fill" /><span className="btn-txt">{t('Confirm refund')}</span></button><button className="link" onClick={onClose}>{t('Keep my place')}</button></div>
        </>}
        {phase === 'processing' && <div className="pay-state"><div className="spinner" /><h4>{t('Initiating refund…')}</h4></div>}
        {phase === 'done' && <div className="pay-state"><svg className="tick" viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="M14 27l8 8 16-17" /></svg><h4>{t('Refund initiated')}</h4><p>{inr(res.amount)} → {res.method}</p><small className="mono">{res.ref}</small><button className="btn btn-dark" onClick={onClose}><span className="btn-fill" /><span className="btn-txt">{t('Done')}</span></button></div>}
        {phase === 'error' && <div className="pay-state"><svg className="cross" viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="M17 17l18 18M35 17L17 35" /></svg><h4>{t('Refund not possible')}</h4><p>{t(res.error)}</p><button className="link" onClick={onClose}>{t('Close')}</button></div>}
      </motion.div>
    </motion.div>
  );
}

export default function Clubs() {
  const { t, lang, L } = useI18n(); const router = useRouter(); const root = useRef(); const now = useNow(30000);
  const { clubs, products, memberships, joinClub, refundMembership, settleClubs, fastForwardClub, user, notify, addToCart, createClub, setCartOpen, vault, demo } = useStore((x) => ({ clubs: x.clubs, products: x.products, memberships: x.memberships, joinClub: x.joinClub, refundMembership: x.refundMembership, settleClubs: x.settleClubs, fastForwardClub: x.fastForwardClub, user: x.user, notify: x.notify, addToCart: x.addToCart, createClub: x.createClub, setCartOpen: x.setCartOpen, vault: vaultOf(x), demo: x.config.demo }), shallow);
  const [open, setOpen] = useState(false); const [boom, setBoom] = useState(0); const [refundFor, setRefundFor] = useState(null);
  const [f, setF] = useState({ pid: 'atta', area: '', target: 20, price: 55 });
  useReveals(root, [lang]);
  useEffect(() => { settleClubs(); }, [now]); // eslint-disable-line
  const need = () => { if (!user) { router.push('/auth?next=/clubs'); return false; } return true; };
  const mine = (cid) => memberships.find((m) => m.clubId === cid && m.userId === user?.id);
  const startJoin = async (c) => {
    if (!need()) return; const res = await joinClub(c.id);
    if (res.ok) { notify(t('Payment received — you joined the club!')); if (res.filled) setBoom((b) => b + 1); } else if (res.cancelled) notify(t('Payment failed — you were not added to the club'), 'err');
  };
  const create = async () => {
    if (!need()) return; if (f.area.trim().length < 3) return notify(t('Add your locality, e.g. Model Town, Jalandhar'), 'err');
    const p = products.find((x) => x.id === f.pid);
    if (!(Number(f.target) >= 5 && Number(f.target) <= 200)) return notify(t('Members needed'), 'err');
    if (!(Number(f.price) > 0 && Number(f.price) < p.price)) return notify(`${t('Club price (₹)')} < ${inr(p.price)}`, 'err');
    const id = await createClub({ pid: f.pid, title: { en: `${p.en} Club`, hi: `${p.hi} क्लब` }, area: f.area, target: Number(f.target), price: Number(f.price), days: 7 }); if (!id) return; setOpen(false); notify(t('Your Food Club is live — pay to take your place as host'));
    startJoin({ id });
  };
  const buy = (c) => { const r = addToCart(c.pid, 1, { clubId: c.id, price: c.price }); if (!r.ok) return notify(t(r.msg), 'err'); setCartOpen(true); };
  return (
    <div ref={root} className="page wrap">
      <Confetti run={boom} />
      <header className="page-head"><p className="eyebrow">{t('Community buying')}</p><Words as="h1" className="h1" text={t('Food Clubs')} /><p className="lead" data-reveal>{t('Neighbours pool their orders. When the club hits its target before the deadline, everyone unlocks the bulk price — otherwise your payment goes to your Vault.')}</p>
        <button className="btn btn-dark" onClick={() => (need() ? setOpen(true) : null)} data-cursor="hover" data-reveal><span className="btn-fill" /><span className="btn-txt">＋ {t('Start a Food Club')}</span></button></header>
      <div className="how" data-reveal>{['Pick a club and pay to join', 'Invite neighbours & friends', 'Target reached by the deadline → price drops for all; if not, the money goes to your Vault'].map((x, i) => <div key={i}><b>{i + 1}</b><span>{t(x)}</span></div>)}</div>
      {user && <div className="vault-bar" data-reveal><span>🏦</span><div><small className="mono">{t('Your Vault')}</small><b>{inr(vault.balance)}</b></div><Link href="/dashboard" className="link">{t('Vault history & refunds')} →</Link></div>}
      <div className="grid3 clubs">
        {clubs.map((c) => {
          const p = products.find((x) => x.id === c.pid); if (!p) return null; const pct = Math.min(100, (c.members / c.target) * 100);
          const m = mine(c.id); const live = m && isLive(m); const failed = c.status === 'failed'; const ended = failed || c.status === 'success' || now >= c.closesAt; const full = c.members >= c.target;
          const unlocked = full && !failed; const [c1, c2] = CAT_STYLE[p.cat]; const left = c.closesAt - now;
          return (
            <motion.article layout className={`club ${unlocked ? 'unlocked' : ''} ${failed ? 'failed' : ''}`} key={c.id} data-reveal>
              <div className="club-art" style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}><span>{p.emoji}</span>{unlocked && <b className="unlock">🔓 {t('Price unlocked')}</b>}{failed && <b className="unlock bad">⌛ {t('Did not fill')}</b>}</div>
              <div className="club-body">
                <h3>{L(c.title)}</h3><p className="mono">📍 {c.area} · {t('hosted by')} {c.host}</p>
                <div className="price-pair"><b>{inr(c.price)}</b><s>{inr(p.price)}</s><span className="chip ok">{t('Save')} {Math.round((1 - c.price / p.price) * 100)}%</span><small>/ {p.unit}</small></div>
                <div className="prog"><i style={{ width: pct + '%' }} /></div>
                <div className="club-meta"><span><b>{c.members}</b>/{c.target} {t('members')} · {t('capacity')}</span><span>{full ? t('Goal reached 🎉') : t('{n} more to unlock', { n: c.target - c.members })}</span></div>
                <p className="club-deadline">⏳ {ended ? `${t('Closed')} ${fmtDate(c.closesAt)}` : `${t('Closes')} ${fmtDate(c.closesAt)} · ${fmtLeft(left)} ${t('left')}`}</p>
                {m && <p className={`club-status ${m.status}`}>
                  {m.status === 'active' && <>✔ {t('You joined')} · {t('paid')} {inr(m.amount)}</>}
                  {m.status === 'confirmed' && <>✔ {t('Prepaid')} {inr(m.amount)} · {t('order confirmed at club price')}</>}
                  {m.status === 'credited' && <>🏦 {inr(m.amount)} {t('credited to your Vault')}</>}
                  {m.status === 'refunded' && <>↩ {inr(m.amount)} {t('refunded to')} {m.refund?.to} · <small className="mono">{m.refund?.ref}</small></>}
                </p>}
                <div className="club-actions">
                  {live && m.status === 'confirmed' && <button className="btn btn-sun" onClick={() => buy(c)} data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">{t('Buy more at club price')}</span></button>}
                  {live && m.status === 'active' && <button className="btn btn-ghost" onClick={() => setRefundFor(m)} data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">↩ {t('Request refund')}</span></button>}
                  {m?.status === 'credited' && <button className="btn btn-ghost" onClick={() => setRefundFor(m)} data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">↩ {t('Refund to original method')}</span></button>}
                  {!live && m?.status !== 'credited' && (ended || full
                    ? <button className="btn btn-ghost" disabled><span className="btn-fill" /><span className="btn-txt">{failed ? t('Closed — did not fill') : ended ? t('Closed') : t('Club full')}</span></button>
                    : <button className="btn btn-dark" onClick={() => startJoin(c)} data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">{t('Join Food Club')} · {inr(c.price)}</span></button>)}
                </div>
                {demo && live && m.status === 'active' && !ended && <button className="link tiny" onClick={async () => { await fastForwardClub(c.id); notify(t('Deadline reached — club closed')); }}>⏩ {t('Demo: jump to the deadline')}</button>}
              </div>
            </motion.article>
          );
        })}
      </div>
      <AnimatePresence>
        {refundFor && <RefundModal key="refund" m={refundFor} club={clubs.find((c) => c.id === refundFor.clubId)} onClose={() => setRefundFor(null)} onRefund={refundMembership} />}
        {open && <motion.div key="create" className="pay-scrim" data-lenis-prevent initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
          <motion.div className="modal" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} onClick={(e) => e.stopPropagation()}>
            <h3 className="h3">{t('Start a Food Club')}</h3>
            <label>{t('Product')}<select value={f.pid} onChange={(e) => setF({ ...f, pid: e.target.value, price: Math.round(products.find((x) => x.id === e.target.value).price * 0.85) })}>{products.map((p) => <option key={p.id} value={p.id}>{p.emoji} {lang === 'hi' ? p.hi : p.en} — {inr(p.price)}</option>)}</select></label>
            <label>{t('Your locality')}<input value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} placeholder="Model Town, Jalandhar" /></label>
            <div className="row2"><label>{t('Members needed')}<input type="number" min="5" max="200" value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })} /></label><label>{t('Club price (₹)')}<input type="number" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></label></div>
            <p className="muted small">{t('The club stays open for 7 days. As host you pay the club price to take the first place.')}</p>
            <div className="row-btns"><button className="btn btn-dark" onClick={create}><span className="btn-fill" /><span className="btn-txt">{t('Create club')}</span></button><button className="link" onClick={() => setOpen(false)}>{t('Cancel')}</button></div>
          </motion.div></motion.div>}
      </AnimatePresence>
    </div>
  );
}
