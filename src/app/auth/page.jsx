import { Suspense } from 'react';
import Auth from '../../views/Auth';
import { PageFallback } from '../PageFallback';

export default function AuthPage() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Auth />
    </Suspense>
  );
}
