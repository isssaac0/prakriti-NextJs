'use client';
import { route } from '../../../src/lazyRoute';
export default route(() => import('../../../src/views/Seller'), { gate: false });
