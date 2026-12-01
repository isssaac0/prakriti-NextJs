'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ProductCard, Stars, Words, useReveals, useSellerRating, useBuyer } from '../components/ui';
import { useStore } from '../store';
import { useI18n } from '../i18n';
import { SELLERS, FARMERS } from '../data/catalog';

export default function Seller() {
  const { id } = useParams(); const buyer = useBuyer(); const { t, L, lang } = useI18n(); const router = useRouter(); const root = useRef();
  const isF = id[0] === 'f'; const ent = isF ? FARMERS.find((x) => x.id === id) : SELLERS.find((x) => x.id === id);
  const { user, orders, products, offers, addReview, notify } = useStore();
  const { rating, count, list } = useSellerRating(id);
  const [stars, setStars] = useState(5); const [text, setText] = useState('');
  useReveals(root, [lang, id]);
  if (!ent) return <div className="page wrap"><p>Not found.</p></div>;
  const mine = isF ? products.filter((p) => offers[p.id]?.active && offers[p.id].fid === id) : products.filter((p) => p.seller === id);
  const hasBought = user && orders.some((o) => o.userId === user.id && o.items.some((i) => (isF ? i.farmerId === id : i.sellerId === id) && i.stage >= 6));
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: list.filter((r) => r.rating === n).length }));
  const place = isF ? `${ent.village}, ${ent.state}` : `${ent.city}, ${ent.state}`;
  const submit = async () => {
    if (!user) return router.push('/auth?next=' + (isF ? '/farmer/' : '/seller/') + id);
    if (text.trim().length < 8) return notify(t('Please write a few more words'), 'err');
    const r = await addReview({ sellerId: id, rating: stars, text: text.trim() });
    if (r.ok !== false) { setText(''); notify(t('Thank you for your review!')); }
  };
  return (
    <div ref={root} className="page wrap">
      <section className="seller-hero" style={{ '--hue': ent.hue }}>
        <div className="seller-avatar">{ent.name[0]}</div>
        <div>
          <p className="eyebrow">{isF ? `🧑‍🌾 ${t('Verified farmer')}` : `🏪 ${t('Verified seller')}`} · {t('since')} {ent.since}</p>
          <Words as="h1" className="h1" text={ent.name} />
          <p className="mono">📍 {place}{isF ? ` · ${ent.acres} ${t('acres')}` : ` · ${ent.owner}`}</p>
          <p className="lead">{L(ent.bio)}</p>
        </div>
        <div className="seller-score"><b>{rating.toFixed(1)}</b><Stars value={rating} size={22} /><small>{count} {t('reviews')}</small></div>
      </section>
      <h2 className="h3" data-reveal>{isF ? t('Direct offers from') : t('Products from')} {ent.name}</h2>
      {isF && <p className="muted" data-reveal>{t('Farmer-direct prices come with a minimum order quantity (MOQ).')}</p>}
      <div className="grid4">{mine.map((p, i) => <ProductCard key={p.id} p={p} i={i} mode={isF ? 'farmer' : 'retail'} />)}</div>
      {mine.length === 0 && <p className="muted">{t('No active listings right now.')}</p>}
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
