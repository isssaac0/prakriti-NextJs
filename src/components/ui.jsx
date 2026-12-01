'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useStore, inr, getStage, useNow } from '../store';
import { useI18n } from '../i18n';
import { CAT_STYLE, SELLERS, FARMERS, STAGES } from '../data/catalog';

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger);

export const useIsoLayout = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export const useBuyer = () => useStore((s) => !s.user || s.user.role === 'customer');

export function useReveals(ref, deps = []) {
  useIsoLayout(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray('[data-reveal]').forEach((el) => {
        gsap.from(el, { y: 56, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
      });
      gsap.utils.toArray('[data-lines]').forEach((el) => {
        gsap.from(el.querySelectorAll('.w > span'), { yPercent: 115, duration: 1, stagger: 0.05, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
      });
    }, ref);
    return () => ctx.revert();
    // eslint-disable-next-line
  }, deps);
}

export function Words({ text, className = '', as: Tag = 'h2', lines = true }) {
  return (
    <Tag className={className} data-lines={lines ? '' : undefined} aria-label={text}>
      {text.split(' ').map((w, i) => (
        <span className="w" key={i} aria-hidden="true"><span>{w}</span>&nbsp;</span>
      ))}
    </Tag>
  );
}

export function Magnetic({ children, strength = 0.35 }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current; if (!el || window.matchMedia('(pointer: coarse)').matches) return;
    const xt = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' }), yt = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    const mv = (e) => { const r = el.getBoundingClientRect(); xt((e.clientX - (r.left + r.width / 2)) * strength); yt((e.clientY - (r.top + r.height / 2)) * strength); };
    const lv = () => { xt(0); yt(0); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerleave', lv);
    return () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerleave', lv); };
  }, [strength]);
  return <span ref={ref} className="magnetic">{children}</span>;
}

export function Btn({ to, href, onClick, children, variant = 'dark', className = '', ...r }) {
  const cls = `btn btn-${variant} ${className}`;
  const target = href ?? to;
  const inner = <><span className="btn-fill" /><span className="btn-txt">{children}</span></>;
  return <Magnetic>{target ? <Link href={target} className={cls} data-cursor="hover" {...r}>{inner}</Link> : <button onClick={onClick} className={cls} data-cursor="hover" {...r}>{inner}</button>}</Magnetic>;
}

export function Marquee({ items, speed = 40, className = '' }) {
  const row = [...items, ...items, ...items, ...items];
  return (
    <div className={`marquee ${className}`}>
      <div className="marquee-track" style={{ animationDuration: `${speed}s` }}>
        {row.map((t, i) => <span key={i}>{t}<i className="dot" /></span>)}
      </div>
    </div>
  );
}

export function Stars({ value, size = 16, onChange }) {
  const [hov, setHov] = useState(0);
  const v = hov || value;
  return (
    <span className="stars" style={{ fontSize: size }} aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button type="button" key={i} disabled={!onChange} onMouseEnter={() => onChange && setHov(i)} onMouseLeave={() => setHov(0)} onClick={() => onChange && onChange(i)} className={i <= Math.round(v) ? 'on' : ''}>★</button>
      ))}
    </span>
  );
}

export function useSellerRating(id) {
  const reviews = useStore((s) => s.reviews);
  const base = SELLERS.find((s) => s.id === id) || FARMERS.find((f) => f.id === id);
  const mine = reviews.filter((r) => r.sellerId === id);
  const extra = mine.filter((r) => !/^r\d+$/.test(r.id));
  const seeded = base ? base.rating * base.count : 0;
  const n = (base?.count || 0) + extra.length;
  const sum = seeded + extra.reduce((a, r) => a + r.rating, 0);
  return { rating: n ? sum / n : 0, count: n, list: mine };
}

/* compact rating chip, linked to the public profile — shown to buyers AND sellers/farmers */
export function RatingBadge({ id, link = true, label = true }) {
  const { rating, count } = useSellerRating(id);
  const isF = id[0] === 'f'; const ent = isF ? FARMERS.find((f) => f.id === id) : SELLERS.find((s) => s.id === id);
  const inner = <><span className="rb-star">★</span><b>{rating.toFixed(1)}</b><small>({count})</small>{label && <span className="rb-name">{ent?.name}</span>}</>;
  return link ? <Link href={`/${isF ? 'farmer' : 'seller'}/${id}`} className="rbadge" data-cursor="hover" onClick={(e) => e.stopPropagation()}>{inner}</Link> : <span className="rbadge">{inner}</span>;
}

export function ProductCard({ p, i = 0, mode = 'retail' }) {
  const { t, lang } = useI18n(); const buyer = useBuyer();
  const add = useStore((s) => s.addToCart); const notify = useStore((s) => s.notify); const offer = useStore((s) => s.offers[p.id]);
  const [c1, c2] = CAT_STYLE[p.cat]; const ref = useRef();
  const direct = mode === 'farmer' && offer?.active; const hasDirect = offer?.active;
  const farmer = hasDirect ? FARMERS.find((f) => f.id === offer.fid) : null;
  const tilt = (e) => {
    const el = ref.current; if (!el || window.matchMedia('(pointer: coarse)').matches) return; const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--rx', `${-y * 9}deg`); el.style.setProperty('--ry', `${x * 11}deg`); el.style.setProperty('--mx', `${x * 16}px`); el.style.setProperty('--my', `${y * 16}px`);
  };
  const reset = () => { const el = ref.current; ['--rx', '--ry'].forEach((k) => el.style.setProperty(k, '0deg')); ['--mx', '--my'].forEach((k) => el.style.setProperty(k, '0px')); };
  const name = lang === 'hi' ? p.hi : p.en;
  const onAdd = () => {
    if (direct) { add(p.id, offer.moq, { mode: 'farmer', fid: offer.fid, price: offer.price, moq: offer.moq }); notify(`${name} · ${offer.moq} ${p.unit} ${t('(farmer-direct) added')}`); }
    else { const r = add(p.id, 1); if (r && !r.ok) notify(t(r.msg), 'err'); else notify(`${name} ${t('added to cart')}`); }
  };
  return (
    <motion.article initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.5, delay: (i % 4) * 0.05 }} className={`pcard ${direct ? 'is-direct' : ''}`} ref={ref} onPointerMove={tilt} onPointerLeave={reset}>
      {(() => { const Art = buyer ? Link : 'div'; return (
      <Art {...(buyer ? { href: `/product/${p.id}`, 'data-cursor': 'hover' } : {})} className="pcard-art" style={{ background: `radial-gradient(circle at 30% 20%, ${c1}, ${c2})` }}>
        {direct ? <span className="badge farm">🧑‍🌾 {t('Farmer-direct')}</span> : p.badge && <span className="badge">{t(p.badge)}</span>}
        <span className="pcard-emoji">{p.emoji}</span><span className="pcard-shadow" />
        {p.stock < 20 && !direct && <span className="low">{t('Only {n} left', { n: p.stock })}</span>}
      </Art>); })()}
      <div className="pcard-body">
        <RatingBadge id={direct ? offer.fid : p.seller} />
        <h3>{buyer ? <Link href={`/product/${p.id}`} data-cursor="hover">{name}</Link> : name}</h3>
        <p className="muted small">{direct ? `${farmer.village}, ${farmer.state}` : p.origin}</p>
        {direct && <p className="moq-chip">📦 {t('MOQ')} {offer.moq} {p.unit} <span>· {t('save {n}%', { n: Math.round((1 - offer.price / p.price) * 100) })}</span></p>}
        {buyer && !direct && hasDirect && <Link href={`/product/${p.id}`} className="direct-hint" data-cursor="hover">🧑‍🌾 {t('Direct from farmer')} {inr(offer.price)} · {t('MOQ')} {offer.moq}</Link>}
        <div className="pcard-row">
          <div><b className="price">{inr(direct ? offer.price : p.price)}</b><span className="muted small"> / {p.unit}</span></div>
          {buyer && <button className="add" data-cursor="hover" disabled={!direct && p.stock === 0} onClick={onAdd} aria-label={t('Add to cart')} title={direct ? `${t('Add MOQ')} (${offer.moq} ${p.unit})` : t('Add to cart')}>+</button>}
        </div>
      </div>
    </motion.article>
  );
}

export function EcoCounter({ big = false }) {
  const { t } = useI18n();
  const now = useNow(250);
  const EPOCH = Date.UTC(2026, 10, 1);
  const kg = 128450 + Math.max(0, (now - EPOCH) / 1000) * 0.06;
  return (
    <div className={`eco-counter ${big ? 'big' : ''}`}>
      <span className="live"><i /> {t('LIVE')}</span>
      <div className="eco-num">{kg.toLocaleString('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}<small>kg</small></div>
      <p>{t('of plastic avoided through our packaging')}</p>
    </div>
  );
}

export function OrderTimeline({ order, onAdvance }) {
  const { t, lang } = useI18n(); const now = useNow(order.live ? 1000 : 60000); // only demo orders need a per-second clock
  const stage = getStage(order, now); const pct = (stage / 6) * 100;
  return (
    <div className="timeline">
      <div className="tl-track"><motion.div className="tl-fill" initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease: 'easeOut' }} /></div>
      <div className="tl-stages">
        {STAGES.map((s, i) => (
          <div key={s.id} className={`tl-stage ${i < stage ? 'done' : ''} ${i === stage ? 'now' : ''}`}>
            <span className="tl-dot">{i <= stage ? s.icon : i + 1}</span>
            <span className="tl-label">{lang === 'hi' ? s.hi : s.en}</span>
          </div>
        ))}
      </div>
      <div className="tl-foot">
        <span className="chip">{stage === 6 ? t('Delivered — enjoy your harvest!') : order.live ? t('Live demo: stages advance every few seconds') : `${t('Status')}: ${lang === 'hi' ? STAGES[stage].hi : STAGES[stage].en}`}</span>
        {stage < 6 && onAdvance && <button className={order.live ? 'link' : 'btn-sm sun'} data-cursor="hover" onClick={onAdvance}>{order.live ? `⚡ ${t('Simulate next stage')}` : `${t('Advance stage')} →`}</button>}
      </div>
    </div>
  );
}

/* ---------- tiny SVG charts ---------- */
export function LineChart({ data, labels, h = 180, color = 'var(--moss)' }) {
  const w = 600, max = Math.max(...data) * 1.15 || 1, step = w / (data.length - 1);
  const pts = data.map((v, i) => [i * step, h - 20 - (v / max) * (h - 40)]);
  const d = pts.map((p, i) => (i ? `L${p[0]},${p[1]}` : `M${p[0]},${p[1]}`)).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="chart" preserveAspectRatio="none">
      <defs><linearGradient id="lg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".28" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <path d={`${d} L${w},${h} L0,${h} Z`} fill="url(#lg)" />
      <motion.path d={d} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.4 }} />
      {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="4" fill="#fff" stroke={color} strokeWidth="2" />)}
      {labels && labels.map((l, i) => <text key={i} x={i * step} y={h - 2} fontSize="11" textAnchor={i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle'} fill="currentColor" opacity=".55">{l}</text>)}
    </svg>
  );
}
export function BarChart({ data, labels, color = 'var(--sun)' }) {
  const max = Math.max(...data) || 1;
  return (
    <div className="bars">
      {data.map((v, i) => (
        <div key={i} className="bar-col"><motion.div className="bar" style={{ background: color }} initial={{ height: 0 }} whileInView={{ height: `${(v / max) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, delay: i * 0.06 }} /><span>{labels[i]}</span></div>
      ))}
    </div>
  );
}
export function Donut({ parts }) {
  const total = parts.reduce((a, p) => a + p.v, 0) || 1; let acc = 0; const R = 54, C = 2 * Math.PI * R;
  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 140 140" className="donut">
        {parts.map((p, i) => { const len = (p.v / total) * C; const el = <circle key={i} cx="70" cy="70" r={R} fill="none" stroke={p.c} strokeWidth="18" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc} transform="rotate(-90 70 70)" />; acc += len; return el; })}
      </svg>
      <ul>{parts.map((p) => <li key={p.l}><i style={{ background: p.c }} />{p.l} <b>{Math.round((p.v / total) * 100)}%</b></li>)}</ul>
    </div>
  );
}

export function Toast() {
  const toast = useStore((s) => s.toast); const [show, setShow] = useState(null);
  useEffect(() => { if (!toast) return; setShow(toast); const id = setTimeout(() => setShow(null), 2600); return () => clearTimeout(id); }, [toast]);
  return <div className={`toast ${show ? 'show' : ''} ${show?.kind === 'err' ? 'err' : ''}`} role="status">{show?.msg}</div>;
}

export function Confetti({ run }) {
  const ref = useRef();
  useEffect(() => {
    if (!run || !ref.current) return;
    const colors = ['#F2A93B', '#2F6B45', '#D9482B', '#B7CDA0', '#4B1F6F'];
    const nodes = Array.from({ length: 90 }, () => { const d = document.createElement('i'); d.style.background = colors[Math.floor(Math.random() * 5)]; ref.current.appendChild(d); return d; });
    gsap.fromTo(nodes, { x: 0, y: 0, rotation: 0, opacity: 1 }, { x: () => gsap.utils.random(-340, 340), y: () => gsap.utils.random(-380, 80), rotation: () => gsap.utils.random(-540, 540), duration: 1.2, ease: 'power3.out', stagger: 0.004 });
    gsap.to(nodes, { y: '+=500', opacity: 0, duration: 1.4, delay: 1.1, ease: 'power1.in', onComplete: () => nodes.forEach((n) => n.remove()) });
  }, [run]);
  return <div className="confetti" ref={ref} />;
}
export const LeafLogo = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true"><path d="M5 27C5 13 13 5 27 5c0 14-8 22-20 22Z" fill="#F2A93B" /><path d="M5 27C11 19 16 15 22 11" stroke="#0F3D2A" strokeWidth="2" strokeLinecap="round" fill="none" /></svg>
);
export { Link };
