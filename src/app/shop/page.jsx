import { Suspense } from 'react';
import { Gate, PageFallback } from '../../components/AppShell';
import Shop from '../../views/Shop';

export default function ShopPage() {
  return (
    <Gate>
      <Suspense fallback={<PageFallback />}>
        <Shop />
      </Suspense>
    </Gate>
  );
}
