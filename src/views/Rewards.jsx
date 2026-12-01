'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import { useStore } from '../store';
import { useI18n } from '../i18n';
import { Words, Confetti, useReveals } from '../components/ui';
import { QUIZ, WHEEL } from '../data/content';

const SEG = 360 / WHEEL.length; const R = 150;
const pt = (a, r) => [R + r * Math.sin((a * Math.PI) / 180), R - r * Math.cos((a * Math.PI) / 180)];

function Wheel() {
  const { t } = useI18n(); const router = useRouter(); const ref = useRef(); const { user, spins, spinWheel, devGrantSpin, refreshRewards, demo, notify } = useStore((s) => ({ user: s.user, spins: s.spins, spinWheel: s.spinWheel, devGrantSpin: s.devGrantSpin, refreshRewards: s.refreshRewards, demo: s.config.demo, notify: s.notify }));
  const [busy, setBusy] = useState(false); const [res, setRes] = useState(null); const [boom, setBoom] = useState(0);
  const spin = async () => {
    if (!user) return router.push('/auth?next=/rewards'); if (spins < 1 || busy) return;
    setBusy(true); setRes(null);
    const r = await spinWheel();
    if (r.ok === false) { setBusy(false); notify(r.error, 'err'); return refreshRewards(); }
    const idx = r.index; const center = (idx + 0.5) * SEG; const jitter = (Math.random() - 0.5) * SEG * 0.6;
    const cur = gsap.getProperty(ref.current, 'rotation') || 0; const want = (((360 - center - jitter) % 360) + 360) % 360;
    const delta = ((want - (cur % 360)) + 360) % 360 + 360 * 6;
    gsap.to(ref.current, { rotation: cur + delta, duration: 5.2, ease: 'power4.out', onComplete: () => {
      const w = WHEEL[idx]; setBusy(false); setRes({ ...w, code: r.code }); refreshRewards();
      if (w.type !== 'none') setBoom((b) => b + 1);
    } });
  };
  return (
    <div className="wheel-card">
      <Confetti run={boom} />
      <div className="wheel-stage">
        <div className="w-pointer" />
        <svg ref={ref} viewBox="0 0 300 300" className="w-svg">
          {WHEEL.map((w, i) => { const a0 = i * SEG, a1 = (i + 1) * SEG; const [x0, y0] = pt(a0, R - 4), [x1, y1] = pt(a1, R - 4); const [tx, ty] = pt(a0 + SEG / 2, R * 0.66);
            return <g key={w.id}><path d={`M${R},${R} L${x0},${y0} A${R - 4},${R - 4} 0 0 1 ${x1},${y1} Z`} fill={w.color} stroke="#FBF8F0" strokeWidth="2" />
              <text x={tx} y={ty} fill="#fff" fontSize="11" fontWeight="800" textAnchor="middle" transform={`rotate(${a0 + SEG / 2} ${tx} ${ty})`} dominantBaseline="middle">{w.label}</text></g>; })}
          <circle cx={R} cy={R} r="26" fill="#FBF8F0" stroke="#0F3D2A" strokeWidth="4" /><text x={R} y={R + 1} textAnchor="middle" dominantBaseline="middle" fontSize="18">🌿</text>
        </svg>
      </div>
      <div className="wheel-ctrl">
        <p className="mono">{t('Spins available')}: <b>{spins}</b></p>
        <button className="btn btn-sun" onClick={spin} disabled={busy || (user && spins < 1)} data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">{busy ? t('Spinning…') : spins > 0 || !user ? t('SPIN THE WHEEL') : t('Spend ₹1,000+ to unlock')}</span></button>
        {res && <div className={`win ${res.type === 'none' ? 'none' : ''}`}>{res.type === 'none' ? t('So close! Better luck next time.') : <>🎉 {t('You won')} <b>{res.label}</b>{res.code && <> — {t('code')} <code>{res.code}</code> {t('added to your coupons')}</>}</>}</div>}
        {demo && user && <button className="link tiny" onClick={async () => { await devGrantSpin(); notify(t('Demo: 1 spin unlocked')); }}>{t('Demo: unlock a spin instantly')}</button>}
        <small className="muted">{t('Place an order of ₹1,000 or more to earn a spin.')}</small>
      </div>
    </div>
  );
}

function Quiz() {
  const { t, lang, L } = useI18n(); const { submitQuiz, notify, user } = useStore((s) => ({ submitQuiz: s.submitQuiz, notify: s.notify, user: s.user })); const router = useRouter(); const [answers, setAnswers] = useState([]);
  const [i, setI] = useState(0); const [sel, setSel] = useState(null); const [score, setScore] = useState(0); const [end, setEnd] = useState(false); const [started, setStarted] = useState(false);
  const q = QUIZ[i]; const opts = Array.isArray(q.o) ? q.o : q.o[lang];
  const pick = (k) => { if (sel !== null) return; setSel(k); setAnswers((a) => { const n = [...a]; n[i] = k; return n; }); if (k === q.a) setScore((s) => s + 1); };
  const next = async () => {
    if (i + 1 < QUIZ.length) { setI(i + 1); setSel(null); return; }
    setEnd(true);
    const r = await submitQuiz(answers);
    if (r.rewarded && r.code) notify(t('Quiz coupon added!'));
  };
  const restart = () => { setI(0); setSel(null); setScore(0); setAnswers([]); setEnd(false); };
  if (!started) return <div className="quiz-card center"><span className="big-emoji">🧠</span><h3 className="h3">{t('Eco Quiz')}</h3><p className="muted">{t('5 questions · 10 points per correct answer · score 4+ to win a coupon')}</p><button className="btn btn-dark" onClick={() => (user ? setStarted(true) : router.push('/auth?next=/rewards'))} data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">{t('Start quiz')}</span></button></div>;
  if (end) return <div className="quiz-card center"><span className="big-emoji">{score >= 4 ? '🏆' : '🌱'}</span><h3 className="h3">{score}/{QUIZ.length}</h3><p className="muted">{score >= 4 ? t('Brilliant! A coupon has been added to your account.') : t('Good effort — read our Journal and try again!')}</p><div className="row-btns"><button className="btn btn-dark" onClick={restart}><span className="btn-fill" /><span className="btn-txt">{t('Play again')}</span></button><Link className="link" href="/journal">{t('Read the Journal')} →</Link></div></div>;
  return (
    <div className="quiz-card"><div className="q-top"><span className="mono">{t('Question')} {i + 1}/{QUIZ.length}</span><div className="prog"><i style={{ width: ((i + 1) / QUIZ.length) * 100 + '%' }} /></div></div>
      <h3 className="h3">{L(q.q)}</h3>
      <div className="q-opts">{opts.map((o, k) => <button key={k} onClick={() => pick(k)} className={sel === null ? '' : k === q.a ? 'right' : k === sel ? 'wrong' : 'dim'} data-cursor="hover">{o}</button>)}</div>
      {sel !== null && <button className="btn btn-sun" onClick={next} data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">{i + 1 < QUIZ.length ? t('Next') : t('Finish')} →</span></button>}
    </div>
  );
}

export default function Rewards() {
  const { t, lang } = useI18n(); const root = useRef(); const s = useStore(); useReveals(root, [lang]);
  const mine = s.orders.filter((o) => o.userId === s.user?.id); const big = mine.some((o) => o.total >= 1000 && o.status === 'ACTIVE' && (o.payment.status === 'paid' || o.stage >= 6));
  const CH = [
    { id: 'ch1', icon: '🛒', en: 'Place an order of ₹1,000+', hi: '₹1,000+ का ऑर्डर दें', done: big, pts: 100 },
    { id: 'ch2', icon: '🤝', en: 'Join a Food Club', hi: 'किसी फ़ूड क्लब से जुड़ें', done: s.memberships.some((m) => m.userId === s.user?.id && (m.status === 'active' || m.status === 'confirmed')), pts: 60 },
    { id: 'ch3', icon: '🧠', en: 'Complete the Eco Quiz', hi: 'इको क्विज़ पूरा करें', done: s.quizDone, pts: 50 },
    { id: 'ch4', icon: '🔁', en: 'Start a subscription', hi: 'सब्सक्रिप्शन शुरू करें', done: s.subs.some((x) => x.userId === s.user?.id), pts: 80 },
    { id: 'ch5', icon: '⭐', en: 'Review a seller', hi: 'किसी विक्रेता को रेटिंग दें', done: s.reviews.some((r) => s.user && r.user === s.user.name.split(' ')[0] + (s.user.name.split(' ')[1] ? ' ' + s.user.name.split(' ')[1][0] + '.' : '')), pts: 40 },
  ];
  const redeem = async () => { if (s.points < 200) return s.notify(t('You need 200 points'), 'err'); const r = await s.redeemPoints(); if (r.ok !== false) s.notify(t('₹50 coupon unlocked!')); };
  return (
    <div ref={root} className="page wrap">
      <header className="page-head"><p className="eyebrow">{t('Rewards & games')}</p><Words as="h1" className="h1" text={t('Play. Earn. Save.')} /><p className="lead" data-reveal>{t('Spend ₹1,000 or more to unlock a spin. Quizzes and challenges earn Green Points you can turn into coupons.')}</p></header>
      <div className="pts-bar" data-reveal><div><small>{t('Green Points')}</small><b>{s.points}</b></div><button className="btn-sm sun" onClick={redeem}>{t('Redeem 200 pts → ₹50 off')}</button><div><small>{t('Spins')}</small><b>{s.spins}</b></div></div>
      <div className="reward-grid"><div data-reveal><Wheel /></div><div data-reveal><Quiz /></div></div>
      <h3 className="h3" data-reveal>{t('Green challenges')}</h3>
      <div className="challenges">{CH.map((c) => { const got = s.claimed.includes(c.id); return (
        <div key={c.id} className={`ch ${c.done ? 'done' : ''}`} data-reveal><span>{c.icon}</span><div><b>{lang === 'hi' ? c.hi : c.en}</b><small>+{c.pts} {t('points')}</small></div>
          {got ? <span className="chip ok">✔ {t('Claimed')}</span> : c.done ? <button className="btn-sm sun" onClick={async () => { const r = await s.claimChallenge(c.id); if (r.ok !== false) s.notify(`+${c.pts} ${t('points')}`); }}>{t('Claim')}</button> : <span className="chip">{t('In progress')}</span>}</div>); })}</div>
      {s.user && <><h3 className="h3" data-reveal>{t('Your coupons')}</h3><div className="coupon-chips static">{s.coupons.filter((c) => s.myCoupons.includes(c.code)).map((c) => <div className="cchip" key={c.code} data-reveal><b>{c.code}</b><small>{c.label[lang]}</small></div>)}</div></>}
    </div>
  );
}
