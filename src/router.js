'use client';
// react-router-dom compatibility layer on top of the Next.js App Router, so page code keeps the same API.
import NextLink from 'next/link';
import { useParams as useNextParams, usePathname, useRouter, useSearchParams as useNextSearchParams } from 'next/navigation';
import { createElement, useCallback, useEffect, useMemo } from 'react';

export function Link({ to, href, ...rest }) { return createElement(NextLink, { href: to ?? href ?? '/', ...rest }); }

export function NavLink({ to, className, children, ...rest }) {
  const pathname = usePathname() || '/';
  const active = pathname === to || (to !== '/' && pathname.startsWith(to + '/'));
  const cls = typeof className === 'function' ? className({ isActive: active }) : [className, active ? 'active' : ''].filter(Boolean).join(' ');
  return createElement(NextLink, { href: to, className: cls || undefined, 'aria-current': active ? 'page' : undefined, ...rest }, children);
}

export function useLocation() {
  const pathname = usePathname() || '/'; const sp = useNextSearchParams(); const s = sp ? sp.toString() : '';
  return useMemo(() => ({ pathname, search: s ? '?' + s : '', hash: '' }), [pathname, s]);
}

export function useNavigate() {
  const router = useRouter();
  return useCallback((to, opts) => {
    if (typeof to === 'number') return to < 0 ? router.back() : router.forward();
    return opts && opts.replace ? router.replace(to) : router.push(to);
  }, [router]);
}

export function useParams() {
  const p = useNextParams() || {}; const out = {};
  for (const k of Object.keys(p)) { const v = Array.isArray(p[k]) ? p[k][0] : p[k]; try { out[k] = decodeURIComponent(v); } catch { out[k] = v; } }
  return out;
}

export function useSearchParams() {
  const router = useRouter(); const pathname = usePathname() || '/'; const sp = useNextSearchParams();
  const params = useMemo(() => new URLSearchParams(sp ? sp.toString() : ''), [sp]);
  const set = useCallback((next, opts) => {
    const cur = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
    const v = typeof next === 'function' ? next(cur) : next;
    const q = (v instanceof URLSearchParams ? v : new URLSearchParams(v)).toString();
    const url = pathname + (q ? '?' + q : '');
    return opts && opts.replace ? router.replace(url) : router.push(url);
  }, [router, pathname]);
  return [params, set];
}

export function Navigate({ to, replace }) {
  const router = useRouter();
  useEffect(() => { replace ? router.replace(to) : router.push(to); }, [router, to, replace]);
  return null;
}
