'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useStore, inr } from '../store';
import { useI18n } from '../i18n';
import { CAT_STYLE, FARMERS, SELLERS } from '../data/catalog';
import { Btn, ProductCard, RatingBadge, Words, useReveals } from '../components/ui';

export default function Product() {
  const params = useParams(); const id = String(params?.id || ''); const { t, lang, L } = useI18n(); const router = useRouter(); const root = useRef();
  const { products, offers, sellers, farmers, ready, addToCart, notify, setCartOpen } = useStore();
  const p = products.find((x) => x.id === id); const offer = offers[id]; const hasDirect = !!offer?.active;
  const farmOnly = !!p?.seller?.startsWith('f') && hasDirect;
  const [mode, setMode] = useState(farmOnly ? 'farmer' : 'retail'); const [qRetail, setQRetail] = useState(1); const [qFarm, setQFarm] = useState(offer?.moq || 1);
  useEffect(() => { setMode(farmOnly ? 'farmer' : 'retail'); setQRetail(1); setQFarm(offer?.moq || 1); }, [id, farmOnly]); // eslint-disable-line
  useReveals(root, [lang, id]);
  if (!p && !ready) return <div className="page wrap" style={{ minHeight: '50vh', display: 'grid', placeItems: 'center' }}><div className="spinner" /></div>;
  if (!p) return <div className="page wrap"><p>Product not found.</p></div>;
  const seller = sellers.find((s) => s.id === p.seller) || SELLERS.find((s) => s.id === p.seller);
  const farmer = hasDirect ? (farmers.find((f) => f.id === offer.fid) || FARMERS.find((f) => f.id === offer.fid)) : null;
  const [c1, c2] = CAT_STYLE[p.cat];
  const name = lang === 'hi' ? p.hi : p.en; const save = hasDirect ? Math.round((1 - offer.price / p.price) * 100) : 0;
  const total = mode === 'farmer' ? offer.price * qFarm : p.price * qRetail; const saved = mode === 'farmer' ? (p.price - offer.price) * qFarm : 0;
  const add = (go) => {
    const r = mode === 'farmer' ? addToCart(p.id, qFarm, { mode: 'farmer', fid: offer.fid, price: offer.price, moq: offer.moq }) : addToCart(p.id, qRetail);
    if (!r.ok) return notify(t(r.msg), 'err');
    notify(r.clamped ? t(r.msg) : `${name} ${t('added to cart')}`, r.clamped ? 'err' : 'ok'); go ? router.push('/checkout') : setCartOpen(true);
  };
  const Step = ({ v, set, min, max = Infinity }) => <div className="qty big"><button disabled={v <= min} onClick={() => set(v - 1)}>−</button><span>{v}</span><button disabled={v >= max} onClick={() => set(v + 1)}>+</button></div>;
  const related = products.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 4);
  return (
    <div ref={root} className="page wrap">
      <p className="crumbs"><Link href="/shop">{t('Shop')}</Link> / {name}</p>
      <div className="pdp">
        <motion.div className="pdp-art" style={{ background: `radial-gradient(circle at 30% 20%, ${c1}, ${c2})` }} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
          <span className="pdp-emoji">{p.emoji}</span>{p.badge && <span className="badge">{t(p.badge)}</span>}
        </motion.div>
        <div className="pdp-info">
          <p className="eyebrow">{p.origin}</p>
          <Words as="h1" className="h1 pdp-h1" text={name} />
          <p className="lead">{t('Certified organic · packed plastic-free · harvested within days of delivery.')}</p>
          <h3 className="h3">{t('How would you like to buy?')}</h3>
          <div className="modes">
            {!farmOnly && (
              <button className={`mode ${mode === 'retail' ? 'on' : ''}`} onClick={() => setMode('retail')} data-cursor="hover">
                <span className="mode-ico">🏪</span><div><b>{t('From the retailer')}</b><small>{seller?.name || 'Prakriti Seller'} · {seller?.city || p.origin}</small>{seller && <RatingBadge id={seller.id} label={false} />}</div>
                <div className="mode-price"><b>{inr(p.price)}</b><small>/ {p.unit}</small></div>
                <ul><li>✔ {t('Any quantity, from 1')} {p.unit}</li><li>✔ {t('Delivery in 24–48 hours')}</li><li>✔ {t('Easy returns')}</li></ul>
              </button>
            )}
            <button className={`mode farm ${mode === 'farmer' ? 'on' : ''}`} disabled={!hasDirect} onClick={() => hasDirect && setMode('farmer')} data-cursor="hover">
              <span className="mode-ico">🧑‍🌾</span>
              {hasDirect ? <><div><b>{t('Directly from the farmer')}</b><small>{farmer?.name || t('Verified farmer')} · {[farmer?.village || farmer?.city, farmer?.state].filter(Boolean).join(', ') || p.origin}</small>{farmer && <RatingBadge id={farmer.id} label={false} />}</div>
                <div className="mode-price"><b>{inr(offer.price)}</b><small>/ {p.unit}</small>{!farmOnly && <em>{t('save {n}%', { n: save })}</em>}</div>
                <ul><li>📦 <b>{t('Minimum order')}: {offer.moq} {p.unit}</b></li><li>✔ {t('Ships from the farm in {d} days', { d: offer.days })}</li><li>✔ {t('Bulk price, no middlemen')}</li></ul></>
                : <div><b>{t('Not available direct')}</b><small>{t('No farmer offer for this product yet')}</small></div>}
            </button>
          </div>
          <div className="buybox">
            {mode === 'retail' ? <div className="bb-row"><div><small className="mono">{t('Quantity')}</small><Step v={qRetail} set={setQRetail} min={1} max={Math.max(1, p.stock)} /></div></div>
              : <div className="bb-row"><div><small className="mono">{t('Quantity')} · {t('MOQ')} {offer.moq} {p.unit}</small><Step v={qFarm} set={setQFarm} min={offer.moq} /></div><p className="moq-note">{qFarm === offer.moq ? t('You are at the minimum order quantity') : t('{n} above the minimum', { n: qFarm - offer.moq })}</p></div>}
            <div className="bb-total"><span>{t('Total')}</span><b>{inr(total)}</b>{saved > 0 && <em>{t('You save')} {inr(saved)}</em>}</div>
            <div className="row-btns"><Btn variant="dark" onClick={() => add(false)}>{t('Add to cart')}</Btn><Btn variant="sun" onClick={() => add(true)}>{t('Buy now')} →</Btn></div>
          </div>
          {hasDirect && <table className="cmp"><thead><tr><th /><th>🏪 {t('Retailer')}</th><th>🧑‍🌾 {t('Farmer-direct')}</th></tr></thead><tbody>
            <tr><td>{t('Price')}</td><td>{inr(p.price)}</td><td><b>{inr(offer.price)}</b></td></tr><tr><td>{t('Min. quantity')}</td><td>1 {p.unit}</td><td>{offer.moq} {p.unit}</td></tr><tr><td>{t('Delivery')}</td><td>1–2 {t('days')}</td><td>{offer.days} {t('days')}</td></tr></tbody></table>}
        </div>
      </div>
      {related.length > 0 && <><h3 className="h3" data-reveal>{t('More like this')}</h3><div className="grid4">{related.map((r, i) => <ProductCard key={r.id} p={r} i={i} />)}</div></>}
    </div>
  );
}
