'use client';

import { useStore } from './store';
import { HI } from './data/hi';

export function useI18n() {
  const lang = useStore((s) => s.lang);
  const t = (en, vars) => {
    let s = lang === 'hi' && HI[en] ? HI[en] : en;
    if (vars) for (const k in vars) s = s.replaceAll('{' + k + '}', vars[k]);
    return s;
  };
  const L = (o) => (o ? (typeof o === 'string' ? o : o[lang] ?? o.en) : '');
  const sellerName = (s) => s?.name;
  return { t, L, lang, sellerName };
}
export const productName = (p, lang) => (lang === 'hi' ? p.hi : p.en);
