'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ProductCard, Stars, Words, useReveals, useSellerRating, useBuyer } from '../components/ui';
import { useStore } from '../store';
import { useI18n } from '../i18n';
import { SELLERS, FARMERS } from '../data/catalog';
import { get as GET } from '../api';

export default function Seller() {
  const params = useParams(); const id = String(params?.id || ''); const buyer = useBuyer(); const { t, L, lang } = useI18n(); const router = useRouter(); const root = useRef();
  const isF = id[0] === 'f';
  const { user, orders, products, offers, sellers, farmers, ready, addReview, sendWholesaleRequest, notify } = useStore();
  const storeEnt = isF ? farmers.find((x) => x.id === id) : sellers.find((x) => x.id === id);
  const staticEnt = isF ? FARMERS.find((x) => x.id === id) : SELLERS.find((x) => x.id === id);
  const [fetched, setFetched] = useState(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    setFetched(null);
    if (!isF && (storeEnt || staticEnt)) return;
    let alive = true; if (!storeEnt && !staticEnt) setLoading(true);
    GET(`/${isF ? 'farmers' : 'sellers'}/${id}`).then((d) => alive && setFetched(d)).catch(() => {}).finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [id, isF, storeEnt, staticEnt]);
  const ent = fetched || storeEnt || staticEnt;
  const { rating, count, list } = useSellerRating(id);
  const [stars, setStars] = useState(5); const [text, setText] = useState('');
  const [wq, setWq] = useState({ crop: '', qty: '', offer: '' }); const [wBusy, setWBusy] = useState(false);
  useReveals(root, [lang, id, !!ent]);
  if (!ent && (!ready || loading)) return <div className="page wrap" style={{ minHeight: '50vh', display: 'grid', placeItems: 'center' }}><div className="spinner" /></div>;
  if (!ent) return <div className="page wrap"><p>{t('Not found.')}</p></div>;
  const mine = isF ? products.filter((p) => offers[p.id]?.active && offers[p.id].fid === id) : products.filter((p) => p.seller === id);
  const hasBought = user && orders.some((o) => o.userId === user.id && o.items.some((i) => (isF ? i.farmerId === id : i.sellerId === id) && i.stage >= 6));
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: list.filter((r) => r.rating === n).length }));
  const place = isF ? [ent.village || ent.city, ent.state].filter(Boolean).join(', ') || 'India' : [ent.city, ent.state].filter(Boolean).join(', ') || 'India';
  const bio = ent.bio?.en || ent.bio?.hi ? L(ent.bio) : isF ? `${t('Organic farmer')}${ent.crops ? ` · ${ent.crops}` : ''}` : t('Verified organic seller on Prakriti.');
  const submit = async () => {
    if (!user) return router.push('/auth?next=' + (isF ? '/farmer/' : '/seller/') + id);
    if (text.trim().length < 8) return notify(t('Please write a few more words'), 'err');
    const r = await addReview({ sellerId: id, rating: stars, text: text.trim() });
    if (r.ok !== false) { setText(''); notify(t('Thank you for your review!')); }
  };
  return (
    <div ref={root} className="page wrap">
      <section className="seller-hero" style={{ '--hue': ent.hue || (isF ? '#E0B050' : '#8DBE6E') }}>
        <div className="seller-avatar">{ent.name[0]}</div>
        <div>
          <p className="eyebrow">{isF ? `🧑‍🌾 ${t('Verified farmer')}` : `🏪 ${t('Verified seller')}`}{ent.since ? ` · ${t('since')} ${ent.since}` : ''}</p>
          <Words as="h1" className="h1" text={ent.name} />
          <p className="mono">📍 {place}{isF ? `${ent.acres ? ` · ${ent.acres} ${t('acres')}` : ''}${ent.crops ? ` · ${ent.crops}` : ''}` : ent.owner ? ` · ${ent.owner}` : ''}</p>
          <p className="lead">{bio}</p>
        </div>
        <div className="seller-score"><b>{rating.toFixed(1)}</b><Stars value={rating} size={22} /><small>{count} {t('reviews')}</small></div>
      </section>
      <h2 className="h3" data-reveal>{isF ? t('Direct offers from') : t('Products from')} {ent.name}</h2>
      {isF && <p className="muted" data-reveal>{t('Farmer-direct prices come with a minimum order quantity (MOQ).')}</p>}
      <div className="grid4">{mine.map((p, i) => <ProductCard key={p.id} p={p} i={i} mode={isF ? 'farmer' : 'retail'} />)}</div>
      {mine.length === 0 && <p className="muted">{t('No active listings right now.')}</p>}
      {isF && (ent.harvests?.filter((h) => h.status !== 'Sold Out').length > 0 || (user && ['customer', 'seller'].includes(user.role))) && (
        <section className="dgrid" style={{ marginTop: 40 }}>
          {ent.harvests?.filter((h) => h.status !== 'Sold Out').length > 0 && (
            <div className="dcard">
              <header><h3>🌾 {t('Available farm harvests')}</h3></header>
              {ent.harvests.filter((h) => h.status !== 'Sold Out').map((h) => (
                <div className="row-link" key={h.id}>
                  <span><b>{h.crop}</b> <small className="muted">· {h.qty.toLocaleString('en-IN')} kg · {h.loc || place}</small></span>
                  <span><b>₹{h.price}/kg</b> <span className={`chip ${h.status === 'Ready' ? 'ok' : 'warn'}`}>{t(h.status)}</span></span>
                </div>
              ))}
            </div>
          )}
          {user && ['customer', 'seller'].includes(user.role) && (
            <div className="dcard">
              <header><h3>🤝 {t('Send wholesale quote')}</h3></header>
              <div className="form-grid">
                <label>{t('Crop')}<input value={wq.crop} onChange={(e) => setWq({ ...wq, crop: e.target.value })} placeholder="e.g. Basmati Paddy" /></label>
                <label>{t('Quantity (kg)')}<input type="number" min="1" value={wq.qty} onChange={(e) => setWq({ ...wq, qty: e.target.value })} placeholder="e.g. 200" /></label>
                <label className="span2">{t('Your offer (₹ / kg)')}<input type="number" min="1" value={wq.offer} onChange={(e) => setWq({ ...wq, offer: e.target.value })} placeholder="e.g. 65" /></label>
              </div>
              <button
                type="button"
                className="btn btn-dark"
                disabled={wBusy}
                onClick={async () => {
                  if (wq.crop.trim().length < 2 || !(Number(wq.qty) >= 1) || !(Number(wq.offer) >= 1)) return notify(t('Fill crop, quantity and price'), 'err');
                  setWBusy(true);
                  const r = await sendWholesaleRequest(id, { crop: wq.crop.trim(), qty: Number(wq.qty), offer: Number(wq.offer), city: user.city || 'India' });
                  setWBusy(false);
                  if (r?.ok !== false) { setWq({ crop: '', qty: '', offer: '' }); notify(t('Wholesale request sent to farmer!')); }
                }}
              >
                <span className="btn-fill" /><span className="btn-txt">{wBusy ? t('Sending…') : t('Send wholesale request')}</span>
              </button>
            </div>
          )}
        </section>
      )}
      <section className="reviews">
        <div className="rev-left" data-reveal>
          <h2 className="h3">{t('Ratings & reviews')}</h2>
          <div className="dist">{dist.map((d) => <div key={d.n}><span>{d.n}★</span><div className="prog"><i style={{ width: `${list.length ? (d.c / list.length) * 100 : 0}%` }} /></div><span>{d.c}</span></div>)}</div>
          <div className="review-form">
            <h4>{t('Share your experience')}</h4>
            {!buyer ? <p className="muted">{t('Only customers with a delivered order can leave reviews.')}</p> : hasBought ? <>
              <Stars value={stars} size={30} onChange={setStars} />
              <textarea rows="3" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('How were the freshness, packaging and delivery?')} />
              <button className="btn btn-dark" onClick={submit} data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">{t('Submit review')}</span></button>
            </> : <p className="muted">{user ? t('Reviews open after a delivered order from this seller.') : t('Sign in and purchase from this seller to leave a review.')} {!user && <Link className="link" href={'/auth?next=/' + (isF ? 'farmer/' : 'seller/') + id}>{t('Sign in')}</Link>}</p>}
          </div>
        </div>
        <div className="rev-list">
          {list.length === 0 && <p className="muted">{t('No reviews yet.')}</p>}
          {list.map((r) => (
            <article className="review" key={r.id} data-reveal>
              <header><b>{r.user}</b><small>{r.city} · {r.date}</small>{r.verified && <span className="chip ok">✔ {t('Verified buyer')}</span>}</header>
              <Stars value={r.rating} /><p>{r.text}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
