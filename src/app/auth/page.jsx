import { Suspense } from 'react';
import { PageFallback } from '../../components/AppShell';
import Auth from '../../views/Auth';

export default function AuthPage() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Auth />
    </Suspense>
  );
}
