import { Suspense } from 'react';
import Shop from '../../views/Shop';
import { Gate } from '../../components/AppShell';
import { PageFallback } from '../PageFallback';

export default function ShopPage() {
  return (
    <Gate>
      <Suspense fallback={<PageFallback />}>
        <Shop />
      </Suspense>
    </Gate>
  );
}
