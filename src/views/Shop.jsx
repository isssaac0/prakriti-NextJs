'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ProductCard, Words, useReveals } from '../components/ui';
import { useStore } from '../store';
import { useI18n } from '../i18n';
import { CATS, SELLERS } from '../data/catalog';

export default function Shop() {
  const { t, lang, L } = useI18n(); const products = useStore((s) => s.products); const offers = useStore((s) => s.offers); const root = useRef();
  const sp = useSearchParams(); const router = useRouter(); const pathname = usePathname();
  const cat = sp.get('cat') || 'all';
  const [buy, setBuy] = useState('retail'); const [q, setQ] = useState(sp.get('q') || ''); const [sort, setSort] = useState('feat'); const [seller, setSeller] = useState('all');
  useEffect(() => { const nextQ = sp.get('q'); if (nextQ !== null) setQ(nextQ); }, [sp]);
  const setCat = (nextCat) => router.replace(nextCat ? `${pathname}?cat=${encodeURIComponent(nextCat)}` : pathname, { scroll: false });
  useReveals(root, [lang]);
  const list = useMemo(() => {
    let r = products.filter((p) => (cat === 'all' || p.cat === cat) && (buy === 'retail' || offers[p.id]?.active) && (seller === 'all' || p.seller === seller) && (p.en + p.hi + p.origin).toLowerCase().includes(q.toLowerCase()));
    if (sort === 'low') r = [...r].sort((a, b) => a.price - b.price); if (sort === 'high') r = [...r].sort((a, b) => b.price - a.price); if (sort === 'rate') r = [...r].sort((a, b) => b.rating - a.rating);
    return r;
  }, [products, cat, q, sort, seller, buy, offers]);
  return (
    <div ref={root} className="page wrap">
      <header className="page-head"><p className="eyebrow">{t('The marketplace')}</p><Words as="h1" className="h1" text={t('Shop the harvest')} /><p className="lead" data-reveal>{t('Every product carries the farm, the village and the farmer behind it.')}</p></header>
      <div className="buy-toggle" data-reveal>
        <button className={buy === 'retail' ? 'on' : ''} onClick={() => setBuy('retail')} data-cursor="hover"><span>🏪</span><div><b>{t('Buy from retailers')}</b><small>{t('Any quantity · fast delivery')}</small></div></button>
        <button className={buy === 'farmer' ? 'on' : ''} onClick={() => setBuy('farmer')} data-cursor="hover"><span>🧑‍🌾</span><div><b>{t('Buy directly from farmers')}</b><small>{t('Lower price · minimum order quantity (MOQ)')}</small></div></button>
      </div>
      <div className="filters" data-reveal>
        <div className="pills">
          <button className={cat === 'all' ? 'on' : ''} onClick={() => setCat(null)} data-cursor="hover">{t('All')}</button>
          {CATS.map((c) => <button key={c.id} className={cat === c.id ? 'on' : ''} onClick={() => setCat(c.id)} data-cursor="hover">{c.emoji} {L(c)}</button>)}
        </div>
        <div className="fsel">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search products, places…')} />
          <select value={seller} onChange={(e) => setSeller(e.target.value)}><option value="all">{t('All sellers')}</option>{SELLERS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          <select value={sort} onChange={(e) => setSort(e.target.value)}><option value="feat">{t('Featured')}</option><option value="low">{t('Price: low to high')}</option><option value="high">{t('Price: high to low')}</option><option value="rate">{t('Top rated')}</option></select>
        </div>
      </div>
      <p className="muted small count">{list.length} {t('products')}</p>
      <div className="grid4">{list.map((p, i) => <ProductCard key={p.id + buy} p={p} i={i} mode={buy} />)}</div>
      {list.length === 0 && <div className="empty"><span>🔍</span><p>{t('No products match your search')}</p></div>}
    </div>
  );
}
