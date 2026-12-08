'use client';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from '../router';
import { AnimatePresence, motion } from 'framer-motion';
import { shallow } from 'zustand/shallow';
import gsap from 'gsap';
import { useStore, calcTotals, inr, shelfQty } from '../store';
import { useI18n } from '../i18n';
import { LeafLogo, Marquee, Magnetic, RatingBadge, useBuyer } from './ui';

export const LINKS = [
  ['/shop', 'Shop'], ['/clubs', 'Food Clubs'], ['/recipes', 'Recipes'], ['/subscribe', 'Subscriptions'], ['/journal', 'Journal'], ['/eco', 'Eco Impact'], ['/rewards', 'Rewards'],
];
// sellers, farmers and admins only see role-relevant pages — no buying, clubs, subscriptions or rewards
export const OPEN_LINKS = [['/journal', 'Journal'], ['/eco', 'Eco Impact']];
export const linksFor = (buyer) => (buyer ? LINKS : OPEN_LINKS);

const InstallIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3v12m0 0l-4-4m4 4l4-4" /><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
  </svg>
);

function useInstallPrompt(onAccepted) {
  const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const [canInstall, setCanInstall] = useState(() => !isStandalone() && !!window.__prkInstallPrompt);
  useEffect(() => {
    const sync = () => setCanInstall(!isStandalone() && !!window.__prkInstallPrompt);
    window.addEventListener('prk-install-ready', sync);
    return () => window.removeEventListener('prk-install-ready', sync);
  }, []);
  const installApp = async () => {
    const p = window.__prkInstallPrompt;
    if (!p) return;
    p.prompt();
    const { outcome } = await p.userChoice.catch(() => ({ outcome: 'dismissed' }));
    if (outcome === 'accepted') {
      window.__prkInstallPrompt = null;
      setCanInstall(false);
      onAccepted?.();
    }
  };
  return { canInstall, installApp };
}

export function Preloader({ onDone }) {
  const { t } = useI18n(); const ref = useRef(); const num = useRef();
  useEffect(() => {
    const o = { v: 0 };
    const tl = gsap.timeline({ onComplete: onDone });
    tl.to(o, { v: 100, duration: 1.8, ease: 'power2.inOut', onUpdate: () => num.current && (num.current.textContent = String(Math.round(o.v)).padStart(3, '0')) })
      .from('.pre-word span', { yPercent: 110, stagger: 0.08, duration: 0.8, ease: 'power4.out' }, 0.1)
      .to('.pre-inner', { opacity: 0, duration: 0.35 })
      .to(ref.current, { yPercent: -100, duration: 0.9, ease: 'power4.inOut' });
    return () => tl.kill();
    // eslint-disable-next-line
  }, []);
  return (
    <div className="preloader" ref={ref}>
      <div className="pre-inner">
        <div className="pre-word"><span>pra</span><span>kri</span><span>ti</span></div>
        <p>{t('Farm-direct organic food from across India')}</p>
        <div className="pre-count"><span ref={num}>000</span>%</div>
      </div>
    </div>
  );
}

export function Curtain() {
  const { pathname } = useLocation();
  return <motion.div key={pathname} className="curtain" initial={{ scaleY: 1 }} animate={{ scaleY: 0 }} transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1], delay: 0.05 }} style={{ originY: 0 }}><LeafLogo size={46} /></motion.div>;
}

export function Nav() {
  const { t, lang } = useI18n(); const [open, setOpen] = useState(false); const buyer = useBuyer();
  const { canInstall, installApp } = useInstallPrompt(() => setOpen(false));
  const { cart, user, setLang, setCartOpen } = useStore((s) => ({ cart: s.cart, user: s.user, setLang: s.setLang, setCartOpen: s.setCartOpen }), shallow);
  const count = cart.reduce((a, l) => a + l.qty, 0); const loc = useLocation(); const [solid, setSolid] = useState(false); const [onDark, setOnDark] = useState(false); const navRef = useRef();
  useEffect(() => { setOpen(false); }, [loc.pathname]);
  useEffect(() => { const f = () => setSolid(window.scrollY > 40); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, []);
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; }, [open]);
  // Is whatever sits behind the (unscrolled) navbar dark? Sample the element under the bar at three x positions, skip the
  // fixed chrome itself, and walk up to the first opaque background. Runs on scroll, resize and after every route change.
  useEffect(() => {
    let raf = 0; const timers = [];
    const lum = (css) => { const m = css.match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(parseFloat); if (a < 0.5) return null; return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
    const darkAt = (x, y) => {
      const el = document.elementsFromPoint(x, y).find((e) => !e.closest('.nav, .menu, .curtain, .preloader, .toast, .drawer, .pay-scrim'));
      for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const l = lum(getComputedStyle(n).backgroundColor); if (l !== null) return l < 0.35; }
      return false; // nothing opaque behind it: page background is cream
    };
    const check = () => {
      raf = 0; const nav = navRef.current; if (!nav) return; const r = nav.getBoundingClientRect(); const y = Math.max(2, r.top + r.height / 2); const w = window.innerWidth;
      const votes = [0.15, 0.5, 0.85].map((f) => darkAt(w * f, y)).filter(Boolean).length; setOnDark(votes >= 2);
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(check); };
    window.addEventListener('scroll', queue, { passive: true }); window.addEventListener('resize', queue);
    queue(); [150, 500, 1100].forEach((ms) => timers.push(setTimeout(queue, ms))); // pages mount behind the route curtain
    return () => { window.removeEventListener('scroll', queue); window.removeEventListener('resize', queue); cancelAnimationFrame(raf); timers.forEach(clearTimeout); };
  }, [loc.pathname]);
  return (
    <>
      <header ref={navRef} className={`nav ${solid ? 'solid' : ''} ${open ? 'open' : ''} ${onDark && !solid && !open ? 'nav-on-dark' : ''}`}>
        <Link to="/" className="logo" data-cursor="hover"><LeafLogo /><span>prakriti</span></Link>
        <nav className="nav-links" aria-label="Primary">
          {(buyer ? LINKS.slice(0, 5) : OPEN_LINKS).map(([to, label]) => <NavLink key={to} to={to} data-cursor="hover">{t(label)}</NavLink>)}
        </nav>
        <div className="nav-tools">
          <div className="lang" role="group" aria-label="Language">
            <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')} data-cursor="hover">EN</button>
            <button className={lang === 'hi' ? 'on' : ''} onClick={() => setLang('hi')} data-cursor="hover">हिं</button>
          </div>
          <Link to={user ? '/dashboard' : '/auth'} className="tool" data-cursor="hover">{user ? user.name.split(' ')[0] : t('Sign in')}</Link>
          {buyer && <button className="tool cartbtn" onClick={() => setCartOpen(true)} data-cursor="hover" aria-label={t('Cart')}>{t('Cart')} <b>{count}</b></button>}
          <button className="menu-btn" onClick={() => setOpen(!open)} data-cursor="hover" aria-label="Menu"><i /><i /></button>
        </div>
      </header>
      <AnimatePresence>
        {open && (
          <motion.div className="menu" data-lenis-prevent initial={{ clipPath: 'circle(0% at 95% 4%)' }} animate={{ clipPath: 'circle(150% at 95% 4%)' }} exit={{ clipPath: 'circle(0% at 95% 4%)' }} transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}>
            <ul>
              {[['/', 'Home'], ...linksFor(buyer), [user ? '/dashboard' : '/auth', user ? 'Dashboard' : 'Sign in']].map(([to, label], i) => (
                <motion.li key={to + label} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 + i * 0.05, duration: 0.6 }}>
                  <Link to={to} data-cursor="hover" onClick={() => setOpen(false)}><em>{String(i + 1).padStart(2, '0')}</em>{t(label)}</Link>
                </motion.li>
              ))}
            </ul>
            <div className="menu-foot"><span>{t('Delivering pan-India across all 28 states & 8 UTs')}</span>{canInstall ? <button type="button" className="install-btn" onClick={installApp}><InstallIcon /><span>{t('Install app')}</span></button> : <span>Jalandhar · Delhi · Mumbai · Bengaluru · Kolkata</span>}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function CartDrawer() {
  const { t, lang } = useI18n(); const nav = useNavigate(); const buyer = useBuyer();
  const s = useStore();
  const coupon = s.coupons.find((c) => c.code === s.couponCode);
  const totals = calcTotals(s.cart, coupon);
  const [code, setCode] = useState(''); const [msg, setMsg] = useState(null);
  const apply = async () => { const r = await s.applyCoupon(code); setMsg(r); if (r.ok) setCode(''); };
  const goto = () => { s.setCartOpen(false); nav('/checkout'); };
  if (!buyer) return null;
  return (
    <AnimatePresence>
      {s.cartOpen && (
        <>
          <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => s.setCartOpen(false)} />
          <motion.aside className="drawer" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'tween', duration: 0.5, ease: [0.76, 0, 0.24, 1] }}>
            <div className="drawer-head"><h3>{t('Your basket')}</h3><button onClick={() => s.setCartOpen(false)} data-cursor="hover" aria-label="Close">✕</button></div>
            <div className="drawer-body" data-lenis-prevent>
              {s.cart.length === 0 && <div className="empty"><span>🧺</span><p>{t('Your basket is empty')}</p><Link to="/shop" onClick={() => s.setCartOpen(false)} className="link">{t('Start shopping')} →</Link></div>}
              {s.cart.map((l) => {
                const p = s.products.find((x) => x.id === l.pid); if (!p) return null;
                return (
                  <div className="line" key={l.key}>
                    <span className="line-emoji">{p.emoji}</span>
                    <div className="line-info"><b>{lang === 'hi' ? p.hi : p.en}</b><small>{l.clubId ? `${t('Food Club price')} · ` : ''}{inr(l.price)} / {p.unit}</small>
                      {l.mode === 'farmer' ? <span className="mode-tag farm">🧑‍🌾 {t('Farmer-direct')} · {t('MOQ')} {l.moq} {p.unit}</span> : <span className="mode-tag">🏪 {t('Retailer')}</span>}
                      <RatingBadge id={l.mode === 'farmer' ? l.fid : p.seller} label={false} />
                      <div className="qty"><button disabled={l.moq && l.qty <= l.moq} onClick={() => (l.qty > (l.moq || 1) ? s.setQty(l.key, l.qty - 1) : l.moq ? null : s.removeLine(l.key))}>−</button><span>{l.qty}</span><button disabled={l.mode !== 'farmer' && shelfQty(s.cart, l.pid) >= p.stock} title={l.mode !== 'farmer' && shelfQty(s.cart, l.pid) >= p.stock ? t('Only {n} left', { n: p.stock }) : undefined} onClick={() => s.setQty(l.key, l.qty + 1)}>+</button></div></div>
                    <div className="line-price"><b>{inr(l.price * l.qty)}</b><button className="x" onClick={() => s.removeLine(l.key)}>{t('Remove')}</button></div>
                  </div>
                );
              })}
            </div>
            {s.cart.length > 0 && (
              <div className="drawer-foot">
                <div className="coupon-row"><input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder={t('Coupon code')} onKeyDown={(e) => e.key === 'Enter' && apply()} /><button onClick={apply} className="btn-sm">{t('Apply')}</button></div>
                {msg && <p className={`hint ${msg.ok ? 'ok' : 'bad'}`}>{t(msg.msg)}</p>}
                {s.couponCode && (
                  <p className={`hint ${totals.error ? 'bad' : 'ok'}`}>
                    🎟 {s.couponCode} · {totals.error ? t(totals.error) : coupon?.type === 'ship' ? t('Free delivery') : `−${inr(totals.discount)}`}{' '}
                    <button className="link" onClick={() => { s.removeCoupon(); setMsg(null); }}>{t('Remove')}</button>
                  </p>
                )}
                <div className="sum"><span>{t('Subtotal')}</span><b>{inr(totals.subtotal)}</b></div>
                <div className="sum"><span>{t('Delivery')}</span><b>{totals.shipping ? inr(totals.shipping) : t('Free')}</b></div>
                <div className="sum total"><span>{t('Total')}</span><b>{inr(totals.total)}</b></div>
                <button className="btn btn-sun wide" onClick={goto} data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">{t('Checkout')} →</span></button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export function Footer() {
  const { t } = useI18n(); const buyer = useBuyer();
  const { canInstall, installApp } = useInstallPrompt();
  return (
    <footer className="footer">
      <Marquee items={['Farm-direct', 'Certified organic', 'Plastic-free packaging', 'Fair price to farmers', 'Made in India']} speed={50} className="foot-marquee" />
      <div className="foot-grid">
        <div>
          <h2 className="foot-big">{t('Eat honest food.')}</h2>
          <div className="row-btns">
            <Magnetic><Link to={buyer ? '/shop' : '/dashboard'} className="btn btn-sun" data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">{buyer ? t('Shop the harvest') : t('Open my dashboard')} →</span></Link></Magnetic>
            {canInstall && <button type="button" className="foot-install" onClick={installApp} data-cursor="hover"><InstallIcon /><span>{t('Install app')}</span></button>}
          </div>
        </div>
        <div className="foot-cols">
          <div><h4>{t('Explore')}</h4>{linksFor(buyer).map(([to, l]) => <Link key={to} to={to}>{t(l)}</Link>)}</div>
          <div><h4>{t('Hubs')}</h4><span>Jalandhar, Punjab</span><span>Kangra, Himachal Pradesh</span><span>Wayanad, Kerala</span><span>Nashik, Maharashtra</span><span>Gangtok, Sikkim</span></div>
          <div><h4>{t('Contact')}</h4><span>hello@prakriti.in</span><span>+91 98765 43210</span><span>Lovely Professional University, Phagwara, Punjab 144411</span></div>
        </div>
      </div>
      <div className="foot-base"><span>© 2026 Prakriti. {t('Farm-direct organic marketplace.')}</span><span>{t('Made with care in India')} 🇮🇳</span></div>
    </footer>
  );
}
