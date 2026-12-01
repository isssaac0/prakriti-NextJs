'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { inr, rid } from '../store';

const UPI_APPS = ['GPay', 'PhonePe', 'Paytm', 'BHIM'];
const addMonths = (d, n) => { const x = new Date(d); x.setMonth(x.getMonth() + n); return x; };
const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/* Simulated UPI Autopay / card e-mandate set-up. Nothing is charged; `onResult({ ok, mandate })` is called once the
   authorisation step has finished, and the caller only activates the subscription when ok === true. */
export default function AutopayModal({ plan, onClose, onResult }) {
  // plan: { items:[{name,emoji,qty}], freqLabel, durM, total, deliveries }
  const cycles = plan.durM; const base = Math.floor(plan.total / cycles); const last = plan.total - base * (cycles - 1);
  const firstDebit = new Date(); const ends = addMonths(firstDebit, cycles);
  const [method, setMethod] = useState('UPI'); const [vpa, setVpa] = useState(''); const [card, setCard] = useState({ no: '', exp: '', cvv: '', name: '' });
  const [consent, setConsent] = useState(false); const [scenario, setScenario] = useState('success');
  const [phase, setPhase] = useState('form'); const [stepTxt, setStepTxt] = useState(''); const [fail, setFail] = useState(''); const [ref, setRef] = useState('');
  const timers = useRef([]); const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []); // closing the modal cancels any pending authorisation
  const fmtCard = (v) => v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
  const fmtExp = (v) => { const d = v.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; };
  const valid = consent && (method === 'UPI' ? /^[\w.-]+@[\w]+$/.test(vpa) : card.no.replace(/\s/g, '').length === 16 && /^\d\d\/\d\d$/.test(card.exp) && card.cvv.length >= 3 && card.name.trim().length > 1);
  const authorise = () => {
    setPhase('processing');
    const upi = method === 'UPI';
    setStepTxt(upi ? `Sending mandate request to ${vpa}…` : 'Contacting your card issuer…');
    later(() => setStepTxt(upi ? 'Waiting for approval in your UPI app…' : 'Verifying with 3-D Secure…'), 1000);
    later(() => setStepTxt(upi ? 'Registering the mandate with NPCI (simulated)…' : 'Registering the e-mandate (simulated)…'), 2000);
    later(() => {
      if (scenario === 'success') { const r = (upi ? 'UMN-' : 'EMD-') + rid() + rid(); setRef(r); setPhase('success'); later(() => onResult({ ok: true, mandate: { type: upi ? 'UPI Autopay' : 'Card mandate', ref: r, label: upi ? vpa : '•••• ' + card.no.replace(/\s/g, '').slice(-4), perCycle: base, lastCycle: last, cycles, authorisedAt: Date.now(), validTill: ends.getTime() } }), 1500); }
      else { setFail(upi ? 'The mandate request expired — it was not approved in your UPI app in time.' : 'Your bank declined the e-mandate registration.'); setPhase('failed'); }
    }, 3000);
  };
  return (
    <motion.div className="pay-scrim" data-lenis-prevent initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="pay" role="dialog" aria-modal="true" aria-label="Set up Autopay" initial={{ y: 60, scale: 0.96, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: 'spring', damping: 24, stiffness: 260 }}>
        <aside className="pay-side">
          <div className="pay-brand"><span>₱</span> PrakritiPay</div>
          <small>Autopay mandate · demo gateway</small>
          <div className="pay-amt"><small>{cycles > 1 ? 'Debited every month' : 'One-time debit'}</small><b>{inr(base)}</b>{cycles > 1 && <small>{cycles} debits · total {inr(plan.total)}</small>}</div>
          <div className="ap-sum">
            <div className="sum"><span>Basket</span><b>{plan.items.map((i) => `${i.emoji}×${i.qty}`).join(' ')}</b></div>
            <div className="sum"><span>Deliveries</span><b>{plan.freqLabel}</b></div>
            <div className="sum"><span>Billing</span><b>Monthly × {cycles}</b></div>
            <div className="sum"><span>First debit</span><b>{fmt(firstDebit)}</b></div>
            <div className="sum"><span>Mandate valid till</span><b>{fmt(ends)}</b></div>
          </div>
          <div className="pay-test"><b>TEST MODE</b><p>No real money is charged. Choose what should happen:</p>
            <label><input type="radio" checked={scenario === 'success'} onChange={() => setScenario('success')} /> ✅ Authorisation succeeds</label>
            <label><input type="radio" checked={scenario === 'failure'} onChange={() => setScenario('failure')} /> ❌ Authorisation fails</label>
          </div>
        </aside>
        <div className="pay-main">
          {phase !== 'processing' && phase !== 'success' && <button className="pay-x" onClick={onClose} aria-label="Close">✕</button>}
          {phase === 'form' && <>
            <h4 style={{ fontFamily: 'var(--f-body)', fontSize: '1.15rem', marginTop: 4 }}>Authorise Autopay</h4>
            <div className="pay-tabs">{[['UPI', 'UPI Autopay'], ['Card', 'Card mandate']].map(([k, l]) => <button key={k} className={method === k ? 'on' : ''} onClick={() => setMethod(k)}>{l}</button>)}</div>
            <div className="pay-pane">
              {method === 'UPI' && <><div className="upi-apps">{UPI_APPS.map((a) => <button key={a} onClick={() => setVpa(`aarav@ok${a.toLowerCase()}`)}>{a}</button>)}</div><label>UPI ID<input value={vpa} onChange={(e) => setVpa(e.target.value)} placeholder="yourname@okhdfcbank" /></label><p className="ap-note">You will get a mandate request in your UPI app. Approve it with your UPI PIN to allow Prakriti to debit up to {inr(Math.max(base, last))} per month.</p></>}
              {method === 'Card' && <><label>Card number<input inputMode="numeric" value={card.no} onChange={(e) => setCard({ ...card, no: fmtCard(e.target.value) })} placeholder="4111 1111 1111 1111" /></label><div className="row2"><label>Expiry<input value={card.exp} onChange={(e) => setCard({ ...card, exp: fmtExp(e.target.value) })} placeholder="MM/YY" /></label><label>CVV<input type="password" inputMode="numeric" maxLength={4} value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, '') })} placeholder="•••" /></label></div><label>Name on card<input value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} placeholder="Aarav Sharma" /></label><button className="link" onClick={() => setCard({ no: '4111 1111 1111 1111', exp: '12/30', cvv: '123', name: 'Aarav Sharma' })}>Fill test card</button></>}
              <label className="ap-consent"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /><span>I authorise Prakriti to debit {inr(base)}{cycles > 1 ? ` every month for ${cycles} months` : ' once'} from this {method === 'UPI' ? 'UPI ID' : 'card'}. I can pause or cancel the subscription — and revoke this mandate — anytime from my dashboard.</span></label>
            </div>
            <button className="pay-btn" disabled={!valid} onClick={authorise}>Authorise {inr(base)} Autopay</button>
          </>}
          {phase === 'processing' && <div className="pay-state"><div className="spinner" /><h4>Setting up Autopay</h4><p>{stepTxt}</p></div>}
          {phase === 'success' && <div className="pay-state"><svg className="tick" viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="M14 27l8 8 16-17" /></svg><h4>Autopay activated</h4><p>Mandate <b>{ref}</b></p><p>Activating your subscription…</p></div>}
          {phase === 'failed' && <div className="pay-state"><svg className="cross" viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="M17 17l18 18M35 17L17 35" /></svg><h4>Authorisation failed</h4><p>{fail}</p><p className="ap-note">Your subscription was not started and nothing was charged.</p><div className="pay-actions"><button className="pay-btn" onClick={() => { setPhase('form'); setScenario('success'); }}>Try again</button><button className="link" onClick={() => onResult({ ok: false })}>Back to plan</button></div></div>}
        </div>
      </motion.div>
    </motion.div>
  );
}
