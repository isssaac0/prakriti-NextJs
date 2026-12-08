import '../src/styles.css';
import Providers from './Providers';

export const metadata = {
  title: 'Prakriti — Organic Marketplace | प्रकृति',
  description: 'Farm-direct organic food from across India. Food Clubs, subscriptions, plastic-free packaging and rewards.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🌿</text></svg>",
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
  },
  appleWebApp: { capable: true, title: 'Prakriti', statusBarStyle: 'default' },
  other: { 'mobile-web-app-capable': 'yes' },
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#0F3D2A' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Fraunces:ital,opsz,wght@0,9..144,300..800;1,9..144,300..800&family=Manrope:wght@300..800&family=Noto+Sans+Devanagari:wght@300..800&family=Tiro+Devanagari+Hindi:ital@0;1&display=swap" rel="stylesheet" />
      </head>
      <body suppressHydrationWarning><Providers>{children}</Providers></body>
    </html>
  );
}
