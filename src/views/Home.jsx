'use client';
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import HeroScene from '../components/HeroScene';
import EcoGlobe from '../components/EcoGlobe';
import Orbit from '../components/Orbit';
import { ReadyContext } from '../components/AppShell';
import { Btn, Marquee, ProductCard, Words, useReveals, EcoCounter, ECO_HEADLINE_STATS, useBuyer } from '../components/ui';
import { useStore, inr } from '../store';
import { useI18n } from '../i18n';
import { ARTICLES, RECIPES } from '../data/content';
import { CAT_STYLE } from '../data/catalog';

const useIsoLayout = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger);

const JOURNEY = [
  { n: '01', state: 'Punjab', place: 'Jalandhar · Phagwara', emoji: '🌾', g: ['#F3E4C2', '#D6A24A'], en: ['Wheat that grew up on canal water and desi compost.', 'Gurmeet ji sows by hand and harvests at dawn.'], hi: ['नहर के पानी और देसी खाद पर पली गेहूँ।', 'गुरमीत जी हाथ से बोते हैं और भोर में कटाई करते हैं।'] },
  { n: '02', state: 'Himachal Pradesh', place: 'Kangra · Kinnaur', emoji: '🍎', g: ['#D6E8F2', '#7FB2C9'], en: ['Apples ripened on terraces above the clouds.', 'Honey gathered by hill families, never heated.'], hi: ['बादलों से ऊपर सीढ़ीदार खेतों में पके सेब।', 'पहाड़ी परिवारों द्वारा बिना गरम किया शहद।'] },
  { n: '03', state: 'Kerala', place: 'Wayanad', emoji: '🌶️', g: ['#F7D3B5', '#C9703A'], en: ['Pepper vines climbing shade trees since the 1950s.', 'Sun-dried on bamboo mats, packed in glass.'], hi: ['1950 के दशक से छायादार पेड़ों पर चढ़ती काली मिर्च की बेलें।', 'बाँस की चटाई पर धूप में सूखी, काँच में पैक।'] },
  { n: '04', state: 'Sikkim', place: 'Gangtok · Pelling', emoji: '🌿', g: ['#CFE3B4', '#4F8F5E'], en: ["India's first fully organic state, and our cardamom home.", 'Grown under alder trees, dried over wood smoke.'], hi: ['भारत का पहला पूर्णतः जैविक राज्य और हमारी इलायची का घर।', 'एल्डर के पेड़ों तले उगी, लकड़ी के धुएँ पर सूखी।'] },
];

function HomeSearch() {
  const { t, lang } = useI18n(); const router = useRouter(); const products = useStore((s) => s.products);
  const [q, setQ] = useState(''); const [open, setOpen] = useState(false); const box = useRef();
  const term = q.trim().toLowerCase();
  const results = useMemo(() => (term ? products.filter((p) => `${p.en} ${p.hi} ${p.origin} ${p.cat}`.toLowerCase().includes(term)) : []), [products, term]);
  useEffect(() => {
    const out = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', out); return () => document.removeEventListener('pointerdown', out);
  }, []);
  const submit = (e) => { e.preventDefault(); if (term) { setOpen(false); router.push(`/shop?q=${encodeURIComponent(q.trim())}`); } };
  return (
    <div className="hsearch" ref={box} data-lenis-prevent>
      <form onSubmit={submit} role="search">
        <span aria-hidden="true">🔍</span>
        <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)} placeholder={t('Search products, places…')} aria-label={t('Search products, places…')} />
        {q && <button type="button" className="hs-clear" onClick={() => setQ('')} aria-label="Clear">✕</button>}
      </form>
      {open && term && (
        <div className="hs-results">
          {results.length === 0 && <p className="hs-empty">{t('No products match your search')}</p>}
          {results.slice(0, 6).map((p) => (
            <Link key={p.id} href={`/product/${p.id}`} className="hs-item" data-cursor="hover">
              <span className="hs-emoji">{p.emoji}</span><span className="hs-name"><b>{lang === 'hi' ? p.hi : p.en}</b><small>{p.origin}</small></span><span className="hs-price">{inr(p.price)} / {p.unit}</span>
            </Link>
          ))}
          {results.length > 6 && <Link href={`/shop?q=${encodeURIComponent(q.trim())}`} className="hs-all" data-cursor="hover">{t('View all products')} ({results.length}) →</Link>}
        </div>
      )}
    </div>
  );
}

export default function Home({ ready: readyProp }) {
  const readyCtx = useContext(ReadyContext);
  const ready = readyProp ?? readyCtx;
  const { t, lang } = useI18n(); const root = useRef(); const buyer = useBuyer();
  const products = useStore((s) => s.products); const clubs = useStore((s) => s.clubs);
  const featured = products.filter((p) => p.featured).slice(0, 8);
  useReveals(root, [lang]);

  useEffect(() => {
    if (!ready) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
      tl.fromTo('.hero-h1 .w > span', { yPercent: 115 }, { yPercent: 0, duration: 1.2, stagger: 0.07, clearProps: 'transform' }, 0.1)
        .fromTo('.hero-eyebrow, .hero-sub, .hero-cta > *', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.1, clearProps: 'all' }, 0.5)
        .fromTo('.hero-chip', { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.8, stagger: 0.12, ease: 'back.out(2)', clearProps: 'all' }, 0.9);
    }, root);
    return () => ctx.revert();
  }, [ready, lang]);

  useIsoLayout(() => {
    const ctx = gsap.context(() => {
      // manifesto scrub
      gsap.fromTo('.mani .mw', { opacity: 0.14 }, { opacity: 1, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: '.mani', start: 'top 75%', end: 'bottom 55%', scrub: true } });
      // hero parallax text
      gsap.to('.hero-copy', { y: -70, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      // horizontal journey
      const mm = gsap.matchMedia();
      mm.add('(min-width: 900px)', () => {
        const track = root.current.querySelector('.j-track');
        const dist = () => track.scrollWidth - window.innerWidth;
        gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.journey', pin: true, scrub: 0.8, end: () => '+=' + dist(), invalidateOnRefresh: true, refreshPriority: 2 } });
        gsap.utils.toArray('.j-emoji').forEach((el) => gsap.to(el, { rotation: 14, y: -30, ease: 'none', scrollTrigger: { trigger: '.journey', scrub: 1, start: 'top top', end: () => '+=' + dist() } }));
        gsap.to('.j-progress i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.journey', scrub: true, start: 'top top', end: () => '+=' + dist() } });
      });
      // eco stat counters
      gsap.utils.toArray('[data-count]').forEach((el) => {
        const to = parseFloat(el.dataset.count); const o = { v: 0 };
        gsap.to(o, { v: to, duration: 2, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true }, onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString('en-IN')) });
      });
      return () => {};
    }, root);
    return () => ctx.revert();
  }, [lang]);

  return (
    <div ref={root}>
      {/* ---------- HERO ---------- */}
      <section className="hero">
        <HeroScene />
        <div className="hero-copy">
          <p className="hero-eyebrow"><span className="pulse" /> {t("India's farm-direct organic marketplace")}</p>
          <Words as="h1" className="hero-h1" lines={false} text={t('Grown by farmers. Delivered with care.')} />
          <p className="hero-sub">{buyer ? t('From Punjab wheat to Sikkim cardamom — real farms, real names, zero plastic. Join Food Clubs, subscribe to your daily basket and earn rewards.') : t('Manage your listings, orders and ratings from one place — and see exactly what buyers see.')}</p>
          {buyer && <HomeSearch />}
          <div className="hero-cta">{buyer ? <><Btn to="/shop" variant="dark">{t('Shop the harvest')} →</Btn><Btn to="/clubs" variant="ghost">{t('Join a Food Club')}</Btn></> : <Btn to="/dashboard" variant="dark">{t('Open my dashboard')} →</Btn>}</div>
        </div>
        <div className="hero-chips">
          <span className="hero-chip">📍 {t('Jalandhar → Delhi in 24h')}</span>
          <span className="hero-chip">🌱 {t('140+ farmer families')}</span>
          <span className="hero-chip">♻️ {t('0% single-use plastic')}</span>
        </div>
        <div className="scroll-cue"><i /> {t('Scroll')}</div>
      </section>

      <Marquee items={['Organic', 'जैविक', 'Farm-direct', 'किसान से सीधे', 'Plastic-free', 'प्लास्टिक-मुक्त', 'Fair price', 'उचित दाम']} className="band" />

      {/* ---------- MANIFESTO ---------- */}
      <section className="mani wrap">
        <p className="eyebrow" data-reveal>{t('Our promise')}</p>
        <p className="mani-text">
          {t('We believe the best food is grown slowly, by people you can name, in soil that is allowed to rest. So we cut out the middlemen, pay farmers fairly, and bring the harvest to your doorstep in packaging the earth can digest.').split(' ').map((w, i) => <span className="mw" key={i}>{w} </span>)}
        </p>
      </section>

      {/* ---------- JOURNEY (pinned horizontal) ---------- */}
      <section className="journey">
        <div className="j-head wrap"><p className="eyebrow">{t('From farm to doorstep')}</p><h2 className="h2">{t('Four states. One honest plate.')}</h2></div>
        <div className="j-track">
          {JOURNEY.map((j) => (
            <article className="j-panel" key={j.n} style={{ '--g1': j.g[0], '--g2': j.g[1] }}>
              <div className="j-art"><span className="j-emoji">{j.emoji}</span></div>
              <div className="j-txt">
                <span className="j-n">{j.n}</span>
                <h3>{j.state}</h3><p className="mono">{j.place}</p>
                {(lang === 'hi' ? j.hi : j.en).map((l, i) => <p key={i}>{l}</p>)}
              </div>
            </article>
          ))}
          <article className="j-panel j-end"><div><h3>{t('…and then to you.')}</h3>{buyer ? <Btn to="/shop" variant="sun">{t('Taste the journey')} →</Btn> : <Btn to="/journal" variant="sun">{t('Read the magazine')} →</Btn>}</div></article>
        </div>
        <div className="j-progress"><i /></div>
      </section>

{buyer && (<>
      {/* ---------- FEATURED ---------- */}
      <section className="wrap sec">
        <div className="sec-head"><div><p className="eyebrow" data-reveal>{t('Fresh this week')}</p><Words className="h2" text={t('Handpicked from our farms')} /></div><Link href="/shop" className="link" data-cursor="hover">{t('View all products')} →</Link></div>
        <div className="grid4">{featured.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</div>
      </section>

</>)}

            {buyer && <Orbit />}

      {/* ---------- ECO ---------- */}
      <section className="eco dark">
        <div className="wrap eco-grid">
          <div>
            <p className="eyebrow light" data-reveal>{t('Sustainable packaging')}</p>
            <Words className="h2 light" text={t('Every kilo of plastic we avoid is counted.')} />
            <p className="lead light" data-reveal>{t('Jute bags, banana-leaf wraps, paper-pulp trays and returnable glass jars. Watch our impact meter tick up in real time.')}</p>
            <EcoCounter />
            <div className="eco-mini">
              {ECO_HEADLINE_STATS.map(([n, l]) => <div key={l}><b data-count={n}>0</b><span>{t(l)}</span></div>)}
            </div>
            <Btn to="/eco" variant="sun">{t('See our full impact')} →</Btn>
          </div>
          <EcoGlobe />
        </div>
      </section>

{buyer && (<>
      {/* ---------- CLUBS ---------- */}
      <section className="wrap sec">
        <div className="sec-head"><div><p className="eyebrow" data-reveal>{t('Community buying')}</p><Words className="h2" text={t('Buy together. Pay less.')} /></div><Link href="/clubs" className="link" data-cursor="hover">{t('All Food Clubs')} →</Link></div>
        <div className="grid3">
          {clubs.slice(0, 3).map((c) => {
            const p = products.find((x) => x.id === c.pid); const pct = Math.min(100, (c.members / c.target) * 100);
            return (
              <Link href="/clubs" className="club-mini" key={c.id} data-reveal data-cursor="hover">
                <div className="cm-top"><span className="cm-emoji" style={{ background: `linear-gradient(135deg, ${CAT_STYLE[p.cat][0]}, ${CAT_STYLE[p.cat][1]})` }}>{p.emoji}</span><div><h4>{lang === 'hi' ? c.title.hi : c.title.en}</h4><small>{c.area}</small></div></div>
                <div className="prog"><i style={{ width: pct + '%' }} /></div>
                <div className="cm-foot"><span>{c.members}/{c.target} {t('members')}</span><b>{inr(c.price)} <s>{inr(p.price)}</s></b></div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ---------- REWARDS ---------- */}
      <section className="rewards-band">
        <div className="wrap rb-grid">
          <div className="wheel-deco" aria-hidden="true"><div className="wd-pointer" /><div className="wd-wheel">{['5%', '₹50', '🚚', '10%', '⭐', '₹100', '🍀', '15%'].map((l, i) => <span key={i} style={{ transform: `rotate(${i * 45 + 22.5}deg) translateY(-120px)` }}>{l}</span>)}</div></div>
          <div>
            <p className="eyebrow" data-reveal>{t('Rewards & games')}</p>
            <Words className="h2" text={t('Spend ₹1,000. Spin the wheel.')} />
            <p className="lead" data-reveal>{t('Unlock discounts, play the eco quiz and complete green challenges to earn points on every order.')}</p>
            <Btn to="/rewards" variant="dark">{t('Play now')} →</Btn>
          </div>
        </div>
      </section>

      {/* ---------- RECIPES ---------- */}
      <section className="wrap sec sec-flow-end">
        <div className="sec-head"><div><p className="eyebrow" data-reveal>{t('Recipe finder')}</p><Words className="h2" text={t("What's in your kitchen?")} /></div><Link href="/recipes" className="link" data-cursor="hover">{t('Find recipes')} →</Link></div>
        <div className="recipe-strip">
          {RECIPES.slice(0, 4).map((r) => (
            <Link href="/recipes" key={r.id} className="rs-card" data-reveal data-cursor="hover"><span>{r.emoji}</span><h4>{lang === 'hi' ? r.hi : r.en}</h4><small>{r.time} min · {t(r.level)}</small></Link>
          ))}
        </div>
      </section>

</>)}

            {/* ---------- JOURNAL ---------- */}
      <section className="wrap sec sec-flow-start">
        <div className="sec-head"><div><p className="eyebrow" data-reveal>{t('The Prakriti Journal')}</p><Words className="h2" text={t('Stories from the soil')} /></div><Link href="/journal" className="link" data-cursor="hover">{t('Read the magazine')} →</Link></div>
        <div className="grid3">
          {ARTICLES.slice(0, 3).map((a) => (
            <Link href={`/journal/${a.id}`} className="acard" key={a.id} data-reveal data-cursor="hover">
              <div className="acard-art" style={{ background: `linear-gradient(135deg, ${a.g[0]}, ${a.g[1]})` }}><span>{a.emoji}</span></div>
              <small className="mono">{a.cat[lang]} · {a.min} {t('min read')}</small><h4>{a.title[lang]}</h4><p className="muted">{a.excerpt[lang]}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------- GIANT TEXT ---------- */}
      <section className="giant" aria-hidden="true"><div className="giant-a">ORGANIC · FARM · FRESH ·</div><div className="giant-b">जैविक · खेत · ताज़ा ·</div></section>
    </div>
  );
}
