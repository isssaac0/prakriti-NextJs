'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { inr } from '../store';

// Demo-only checkout: shows a fake QR code, waits a few seconds ("customer scans"), then confirms. No real money, no real QR.
const N = 25;
function qrCells(seed) {
  let h = 2166136261; for (const ch of seed) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0) / 4294967296);
  const finder = (x, y) => { const f = (ox, oy) => { const dx = x - ox, dy = y - oy; if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return null; return dx === 0 || dy === 0 || dx === 6 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4); }; return f(0, 0) ?? f(N - 7, 0) ?? f(0, N - 7); };
  const out = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const nearFinder = (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9); const v = nearFinder ? finder(x, y) === true : rnd() > 0.5; if (v) out.push([x, y]); }
  return out;
}

export default function FakePay() {
  const [job, setJob] = useState(null); const [phase, setPhase] = useState('scan'); const [left, setLeft] = useState(6); const timers = useRef([]);
  const clear = () => { timers.current.forEach((t) => { clearTimeout(t); clearInterval(t); }); timers.current = []; };
  useEffect(() => { const on = (e) => { clear(); setLeft(6); setPhase('scan'); setJob(e.detail); }; window.addEventListener('prk-fakepay', on); return () => { window.removeEventListener('prk-fakepay', on); clear(); }; }, []);
  const finish = (result, delay = 1400) => { timers.current.push(setTimeout(() => { const j = job; setJob(null); j?.resolve(result); }, delay)); };
  const pay = () => { clear(); setPhase('processing'); timers.current.push(setTimeout(() => { setPhase('success'); finish({ ok: true }); }, 1200)); };
  const fail = () => { clear(); setPhase('failed'); finish({ ok: false, reason: 'Payment failed' }); };
  const close = () => { clear(); const j = job; setJob(null); j?.resolve({ ok: false, reason: 'Payment window closed' }); };
  // after the QR appears, "scan" completes by itself in a few seconds
  useEffect(() => {
    if (!job || phase !== 'scan') return undefined;
    const iv = setInterval(() => setLeft((n) => n - 1), 1000); timers.current.push(iv);
    return () => clearInterval(iv);
  }, [job, phase]);
  useEffect(() => { if (job && phase === 'scan' && left <= 0) pay(); }, [left]); // eslint-disable-line react-hooks/exhaustive-deps
  const cells = useMemo(() => (job ? qrCells(job.payment.razorpayOrderId) : []), [job]);
  return (
    <AnimatePresence>
      {job && (
        <motion.div className="pay-scrim" data-lenis-prevent initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="pay" role="dialog" aria-modal="true" aria-label="Pay with UPI QR" initial={{ y: 60, scale: 0.96, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: 'spring', damping: 24, stiffness: 260 }}>
            <aside className="pay-side">
              <div className="pay-brand"><span>₱</span> PrakritiPay</div>
              <small>Instant UPI &amp; Secure Checkout</small>
              <div className="pay-amt"><small>{job.desc}</small><b>{inr(job.payment.amount / 100)}</b></div>
              <div className="pay-test"><b>256-BIT ENCRYPTED</b><p>Verified server-side order &amp; payment settlement.</p></div>
            </aside>
            <div className="pay-main">
              <button className="pay-x" onClick={close} aria-label="Close" disabled={phase === 'processing' || phase === 'success'}>✕</button>
              {phase === 'scan' && (
                <div className="pay-state">
                  <h4>Scan to pay with any UPI app</h4>
                  <svg viewBox={`-2 -2 ${N + 4} ${N + 4}`} width="220" height="220" className="pay-qr" style={{ background: '#fff', borderRadius: 12, border: '1px solid #d6dfec' }} shapeRendering="crispEdges" aria-label="UPI Payment QR code">{cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#0B2A5B" />)}</svg>
                  <p>Waiting for payment… <b>{Math.max(left, 0)}s</b></p>
                  <button className="pay-btn" onClick={pay}>I've scanned — pay {inr(job.payment.amount / 100)}</button>
                  <button className="link" onClick={fail}>Cancel payment</button>
                </div>
              )}
              {phase === 'processing' && <div className="pay-state"><div className="spinner" /><h4>Confirming payment</h4><p>Please don't close this window</p></div>}
              {phase === 'success' && <div className="pay-state"><svg className="tick" viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="M14 27l8 8 16-17" /></svg><h4>Payment successful</h4><p>{inr(job.payment.amount / 100)} paid</p></div>}
              {phase === 'failed' && <div className="pay-state"><svg className="cross" viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="M17 17l18 18M35 17L17 35" /></svg><h4>Payment failed</h4><p>Nothing was charged</p></div>}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
