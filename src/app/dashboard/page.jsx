import { Suspense } from 'react';
import Dashboard from '../../views/Dashboard';
import { PageFallback } from '../PageFallback';

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Dashboard />
    </Suspense>
  );
}
