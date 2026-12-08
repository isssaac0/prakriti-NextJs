'use client';
import { route } from '../../src/lazyRoute';
export default route(() => import('../../src/views/Journal').then((m) => ({ default: m.Journal })), { gate: false });
