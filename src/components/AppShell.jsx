'use client';

import { Component, createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useStore } from '../store';
import { Curtain, Footer, Nav, Preloader, CartDrawer } from './Chrome';
import { Toast } from './ui';
import FakePay from './FakePay';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  ScrollTrigger.defaults({ fastScrollEnd: true });
}

export let lenis;

const ReadyContext = createContext(false);
export const useAppReady = () => useContext(ReadyContext);

export const PageFallback = () => (
  <div className="page wrap grid min-h-[60vh] place-items-center" role="status" aria-live="polite">
    <div className="spinner" />
  </div>
);

export function Gate({ children }) {
  const user = useStore((s) => s.user);
  const logout = useStore((s) => s.logout);
  if (!user || user.role === 'customer') return children;
  return (
    <div className="page wrap blocked">
      <span>🔒</span>
      <h1 className="h2">This area is for customers</h1>
      <p className="lead">You are signed in as a <b>{user.role}</b>. Buying, Food Clubs, subscriptions and rewards are only available to customer accounts — your tools live in your dashboard.</p>
      <div className="row-btns">
        <Link href="/dashboard" className="btn btn-dark"><span className="btn-fill" /><span className="btn-txt">Go to my dashboard →</span></Link>
        <button className="link" onClick={logout}>Sign out &amp; switch account</button>
      </div>
    </div>
  );
}

// catches render errors instead of leaving a blank page
class ErrorBoundary extends Component {
  state = { err: null };
  static getDerivedStateFromError(err) { return { err }; }
  componentDidCatch(err) { console.error('Page error:', err); }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="page wrap blocked">
        <span>🌧️</span>
        <h1 className="h2">Something went wrong loading this page</h1>
        <p className="lead">This can happen on a flaky connection. Your basket and account are safe.</p>
        <div className="row-btns">
          <button className="btn btn-dark" onClick={() => location.reload()}><span className="btn-fill" /><span className="btn-txt">Reload page</span></button>
          <Link href="/" className="link" onClick={() => this.setState({ err: null })}>Back to home</Link>
        </div>
      </div>
    );
  }
}

export default function AppShell({ children }) {
  const pathname = usePathname() || '/';
  const lang = useStore((s) => s.lang);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const st = () => useStore.getState();
    (async () => {
      await useStore.persist.rehydrate();
      if (!active) return;
      useStore.setState({ hydrated: true });
      st().bootstrap();
    })();
    let n = 0;
    const id = setInterval(() => {
      if (!st().ready || document.hidden) return;
      n += 1;
      st().refreshOrders();
      if (n % 2 === 0) st().settleClubs();
    }, 10000);
    return () => { active = false; clearInterval(id); };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.classList.toggle('hi', lang === 'hi');
  }, [lang]);

  useEffect(() => {
    lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true, syncTouch: false });
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (t) => lenis.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(raf); lenis.destroy(); };
  }, []);

  useEffect(() => {
    if (lenis) lenis.options.smoothWheel = !/^\/(dashboard|checkout|auth|admin-login)/.test(pathname);
  }, [pathname]);

  useEffect(() => {
    lenis?.scrollTo(0, { immediate: true });
    window.scrollTo(0, 0);
    const id = setTimeout(() => ScrollTrigger.refresh(), 700);
    return () => clearTimeout(id);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = ready ? '' : 'hidden';
    if (lenis) ready ? lenis.start() : lenis.stop();
  }, [ready]);

  return (
    <ReadyContext.Provider value={ready}>
      <div className="grain" />
      {!ready && (
        <Preloader
          onDone={() => {
            try { sessionStorage.setItem('prk-pre', '1'); } catch { /* storage blocked */ }
            setReady(true);
          }}
        />
      )}
      <Nav />
      <CartDrawer />
      <Toast />
      <FakePay />
      <Curtain />
      <main id="main" key={pathname.startsWith('/journal/') ? 'article' : pathname}>
        <ErrorBoundary key={pathname}>{children}</ErrorBoundary>
      </main>
      <Footer />
    </ReadyContext.Provider>
  );
}
