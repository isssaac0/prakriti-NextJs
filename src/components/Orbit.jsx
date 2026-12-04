'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useStore, inr } from '../store';
import { useI18n } from '../i18n';
import { Btn } from './ui';
import { CAT_STYLE } from '../data/catalog';

const useIsoLayout = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger);

// Two-column section: left = orbiting packs, right = copy + CTA.
// One ring of 6 large packs (radius .36, pack .20 x .25 of the square stage). Checked numerically over every
// rotation angle: packs never touch each other and stay inside the stage; the hub circle in the middle is clear of them.
// The pack passing the top of the ring is the "featured" product shown on the right.
const RING = ['rice', 'ghee', 'turmeric', 'honey', 'atta', 'pepper'];
const KIND = { grain: 'pouch', pulse: 'pouch', spice: 'pouch', veg: 'pouch', pantry: 'jar', dairy: 'jar', bakery: 'box', fruit: 'box' };

// unit is stored as 'kg' for some products and '250 g' for others — always show a quantity ("1 kg", "250 g")
const qty = (unit) => (/^\d/.test(unit) ? unit : `1 ${unit}`);

function Packet({ p, lang, label, on }) {
  const [c1, c2] = CAT_STYLE[p.cat]; const kind = KIND[p.cat] || 'pouch';
  return (
    <div className={`pk pk-${kind} ${on ? 'on' : ''}`} style={{ '--c1': c1, '--c2': c2 }}>
      <i className="pk-top" />
      <div className="pk-body"><span className="pk-emoji">{p.emoji}</span><b>{lang === 'hi' ? p.hi : p.en}</b><small>{qty(p.unit)}</small></div>
      <em className="pk-leaf">🌿 {label}</em>
    </div>
  );
}

export default function Orbit() {
  const { t, lang } = useI18n(); const products = useStore((s) => s.products); const root = useRef(); const [idx, setIdx] = useState(0); const last = useRef(0);
  const get = (id) => products.find((p) => p.id === id);
  const count = RING.filter((id) => get(id)).length; // products arrive async from /bootstrap — (re)build the pin once the packs exist
  useIsoLayout(() => {
    const el = root.current; const stage = el.querySelector('.orbit-stage'); let S = stage.clientWidth; let prog = 0;
    const slots = [...el.querySelectorAll('.orb-slot')]; const n = slots.length || 1; const R = 0.36;
    if (!slots.length) return undefined;
    // place every pack with plain trigonometry so the circle stays exact at any size
    const upd = (p) => {
      prog = p; const rot = p * 360;
      slots.forEach((sl, i) => {
        const th = ((i * 360) / n + rot) * (Math.PI / 180);
        sl.style.transform = `translate3d(${S / 2 + Math.sin(th) * R * S}px, ${S / 2 - Math.cos(th) * R * S}px, 0)`;
      });
      const f = (((Math.round((-rot * n) / 360)) % n) + n) % n; if (f !== last.current) { last.current = f; setIdx(f); }
    };
    const onResize = () => { S = stage.clientWidth; stage.style.setProperty('--size', S + 'px'); upd(prog); };
    window.addEventListener('resize', onResize); onResize();
    const st = ScrollTrigger.create({ trigger: el, start: 'top top', end: '+=320%', pin: true, scrub: 0.6, refreshPriority: 1, onRefresh: onResize, onUpdate: (s) => upd(s.progress) });
    const rf = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => { cancelAnimationFrame(rf); window.removeEventListener('resize', onResize); st.kill(); };
  }, [count]);
  const cp = get(RING[idx]);
  return (
    <section className="orbit" ref={root} aria-label={t('Packed with care')}>
      <div className="wrap orbit-grid">
        <div className="orbit-left">
          <div className="orbit-stage">
            <span className="orb-track orb-t-outer" />
            <div className="orb-ring">{RING.map((id, i) => { const p = get(id); return p ? <div className="orb-slot" key={id}><Packet p={p} lang={lang} label={t('ORGANIC')} on={i === idx} /></div> : null; })}</div>
            <div className="orb-hub" aria-hidden="true"><span key={cp?.id}>{cp?.emoji}</span></div>
          </div>
        </div>
        <div className="orbit-right">
          <p className="eyebrow">{t('Packed with care')}</p>
          <h2 className="h2">{t('Every pack tells you where it grew.')}</h2>
          <p className="orbit-desc">{t('Jute pouches, glass jars and paper-pulp boxes — each one labelled with its farm, village and farmer. Scroll to turn the shelf and meet the harvest, one pack at a time.')}</p>
          <div className="orbit-now" aria-live="polite">
            <span aria-hidden="true">{cp?.emoji}</span>
            <div><small className="mono">{t('Organic')} · {t('Plastic-free')}</small><h3 key={cp?.id}>{cp ? (lang === 'hi' ? cp.hi : cp.en) : ''}</h3><p>{cp && `${inr(cp.price)} / ${cp.unit} · ${cp.origin}`}</p></div>
          </div>
          <div className="orbit-cta">
            <Btn to={cp ? `/product/${cp.id}` : '/shop'} variant="dark">{t('View product')} →</Btn>
            <Link href="/shop" className="link" data-cursor="hover">{t('Browse all products')}</Link>
          </div>
          <div className="orbit-dots" aria-hidden="true">{RING.map((id, i) => <i key={id} className={i === idx ? 'on' : ''} />)}</div>
          <p className="orbit-hint">{t('Keep scrolling — the shelf turns')} ↓</p>
        </div>
      </div>
    </section>
  );
}
