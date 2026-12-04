'use client';
import { Component, createContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useStore } from '../store';
import { useI18n } from '../i18n';
import { Nav, Footer, CartDrawer, Preloader, Curtain } from './Chrome';
import { Toast, useBuyer } from './ui';
import FakePay from './FakePay';

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger);

export const ReadyContext = createContext(true);

class ErrorBoundary extends Component {
  constructor(p) {
    super(p);
    this.state = { err: null };
  }
  static getDerivedStateFromError(err) {
    return { err };
  }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <main className="page wrap" style={{ paddingTop: '8rem', paddingBottom: '5rem', maxWidth: 640 }}>
        <p className="eyebrow">Oops</p>
        <h1 className="h2">Something on this page tripped.</h1>
        <p className="muted" style={{ margin: '1rem 0 1.5rem' }}>{String(this.state.err?.message || this.state.err)}</p>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <Link href="/" className="btn btn-dark" onClick={() => this.setState({ err: null })}>
            <span className="btn-fill" /><span className="btn-txt">Back to Home</span>
          </Link>
          <button className="btn btn-cream" onClick={() => this.setState({ err: null })}>
            <span className="btn-fill" /><span className="btn-txt">Try again</span>
          </button>
        </div>
      </main>
    );
  }
}

/* Buying pages (shop, product, checkout, clubs, subscriptions, rewards) are customer-only */
export function Gate({ children }) {
  const { t } = useI18n();
  const buyer = useBuyer();
  const role = useStore((s) => s.user?.role);
  if (buyer) return children;
  return (
    <main className="page wrap" style={{ paddingTop: '9rem', paddingBottom: '6rem', maxWidth: 620 }}>
      <p className="eyebrow">{t(role === 'farmer' ? 'Farmer' : role === 'seller' ? 'Seller' : 'Admin')}</p>
      <h1 className="h2">{t('Customer account required')}</h1>
      <p className="muted" style={{ margin: '1rem 0 2rem' }}>
        {t('You are signed in with a partner account. Storefront buying, clubs, subscriptions and rewards are for customer accounts — switch to your dashboard to manage listings and orders.')}
      </p>
      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
        <Link href="/dashboard" className="btn btn-dark"><span className="btn-fill" /><span className="btn-txt">{t('Open my dashboard')} →</span></Link>
        <Link href="/" className="btn btn-cream"><span className="btn-fill" /><span className="btn-txt">{t('Back to Home')}</span></Link>
      </div>
    </main>
  );
}

export default function AppShell({ children }) {
  const lang = useStore((s) => s.lang);
  const pathname = usePathname() || '/';
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    const seen = typeof window !== 'undefined' && sessionStorage.getItem('prk-intro');
    if (seen) setIntroDone(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await useStore.persist.rehydrate();
      if (cancelled) return;
      useStore.setState({ hydrated: true });
      useStore.getState().bootstrap();
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const iv = setInterval(() => {
      const s = useStore.getState();
      s.settleClubs();
      if (s.user) s.refreshOrders();
    }, 20000);
    return () => clearInterval(iv);
  }, []);

  // keep catalog & current user session fresh across tabs / browsers / role approvals
  useEffect(() => {
    const tick = () => {
      const s = useStore.getState();
      s.pollCatalog();
      if (s.token) s.syncSession();
    };
    const iv = setInterval(tick, 15000);
    const onFocus = () => tick();
    const onVis = () => { if (document.visibilityState === 'visible') tick(); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(iv);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('hi', lang === 'hi');
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    const onTick = (t) => lenis.raf(t * 1000);
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
      delete window.__lenis;
    };
  }, []);

  useEffect(() => {
    if (window.__lenis) window.__lenis.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
  }, [pathname]);

  const finishIntro = () => {
    try { sessionStorage.setItem('prk-intro', '1'); } catch {}
    setIntroDone(true);
  };

  return (
    <ReadyContext.Provider value={introDone}>
      {!introDone && <Preloader onDone={finishIntro} />}
      <Curtain />
      <Nav />
      <CartDrawer />
      <Toast />
      <FakePay />
      <ErrorBoundary key={pathname}>{children}</ErrorBoundary>
      <Footer />
    </ReadyContext.Provider>
  );
}
