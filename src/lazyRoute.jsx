'use client';
import dynamic from 'next/dynamic';
import Gate from './components/Gate';
import { useReady } from './appctx';

const PageFallback = () => <div className="page wrap" role="status" aria-live="polite" style={{ minHeight: '60vh', display: 'grid', placeItems: 'center' }}><div className="spinner" /></div>;

// Route-level code splitting (same as the old React.lazy pages). Pages are browser-only (WebGL, Leaflet, localStorage), so no SSR.
export function route(loader, { gate = false } = {}) {
  const Page = dynamic(loader, { ssr: false, loading: PageFallback });
  return function Route() {
    const ready = useReady();
    return gate ? <Gate><Page ready={ready} /></Gate> : <Page ready={ready} />;
  };
}
