'use client';
import dynamic from 'next/dynamic';
import { Suspense, useEffect } from 'react';

// The whole app chrome (Lenis, GSAP, Zustand-persist, WebGL) is browser-only, same as the old SPA.
const AppShell = dynamic(() => import('../src/AppShell'), { ssr: false });

export default function Providers({ children }) {
  useEffect(() => {
    // PWA install prompt + service worker (was in main.jsx)
    window.__prkInstallPrompt = null;
    const onPrompt = (e) => { e.preventDefault(); window.__prkInstallPrompt = e; window.dispatchEvent(new Event('prk-install-ready')); };
    const onInstalled = () => { window.__prkInstallPrompt = null; window.dispatchEvent(new Event('prk-install-ready')); };
    window.addEventListener('beforeinstallprompt', onPrompt); window.addEventListener('appinstalled', onInstalled);
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('/sw.js').catch(() => {});
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);
  return <Suspense fallback={null}><AppShell>{children}</AppShell></Suspense>;
}
