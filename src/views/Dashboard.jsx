'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore, inr, getStage, useNow, isLive, vaultOf } from '../store';
import { useI18n } from '../i18n';
import { Stars, OrderTimeline, LineChart, BarChart, Donut, useSellerRating, EcoCounter, RatingBadge } from '../components/ui';
import { PageFallback } from '../components/AppShell';
import { CATS, SELLERS, STAGES, MANDI, FARMERS } from '../data/catalog';
import { GALLERY } from '../data/gallery';

const advanceStage = async (s, o) => { const to = Math.min(6, getStage(o) + 1); if (await s.advanceOrder(o.id)) s.notify(`${o.id} → ${STAGES[to].en}`); };

const Stat = ({ icon, label, value, sub, tone }) => <div className={`kpi ${tone || ''}`}><span className="kpi-i">{icon}</span><small>{label}</small><b>{value}</b>{sub && <em>{sub}</em>}</div>;
const Card = ({ title, children, right, className = '' }) => <section className={`dcard ${className}`} {...(/olist|scroll-box/.test(className) ? { 'data-lenis-prevent': '' } : {})}><header><h3>{title}</h3>{right}</header>{children}</section>;
const Empty = ({ icon = '🌾', text }) => <div className="empty small"><span>{icon}</span><p>{text}</p></div>;

function RatingBanner({ id }) {
  const { t } = useI18n(); const { rating, count, list } = useSellerRating(id); const isF = id[0] === 'f';
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: list.filter((r) => r.rating === n).length }));
  return (
    <div className="rating-banner">
      <div className="rbn-score"><small className="mono">{t('Your rating')}</small><b>{rating.toFixed(1)}</b><Stars value={rating} size={20} /><small>{count} {t('reviews')}</small></div>
      <div className="rbn-dist">{dist.map((d) => <div key={d.n}><span>{d.n}★</span><div className="prog"><i style={{ width: `${list.length ? (d.c / list.length) * 100 : 0}%` }} /></div><span>{d.c}</span></div>)}</div>
      <Link className="btn-sm sun" href={`/${isF ? 'farmer' : 'seller'}/${id}`}>{t('Public profile (what buyers see)')} →</Link>
    </div>
  );
}
function ReviewsPanel({ id }) {
  const { t } = useI18n(); const { rating, count, list } = useSellerRating(id);
  return (<div className="dgrid"><Card title={t('Customer ratings')}><div className="score-big"><b>{rating.toFixed(1)}</b><Stars value={rating} size={22} /><small>{count} {t('reviews')}</small></div><Link className="link" href={`/${id[0] === 'f' ? 'farmer' : 'seller'}/${id}`}>{t('View public profile')} →</Link></Card>
    <Card title={t('Latest reviews')}>{list.slice(0, 8).map((r) => <div className="review" key={r.id}><header><b>{r.user}</b><small>{r.city} · {r.date}</small></header><Stars value={r.rating} /><p>{r.text}</p></div>)}</Card></div>);
}

function StageChip({ order }) {
  const { lang } = useI18n(); const now = useNow(1000); const st = getStage(order, now);
  return <span className={`chip ${st === 6 ? 'ok' : 'warn'}`}>{lang === 'hi' ? STAGES[st].hi : STAGES[st].en}</span>;
}
const ModeLine = ({ i, t }) => <div className="sl-sub">{i.mode === 'farmer' ? <span className="mode-tag farm">🧑‍🌾 {t('Farmer-direct')} · MOQ {i.moq}</span> : <span className="mode-tag">🏪 {t('Retailer')}</span>}<RatingBadge id={i.mode === 'farmer' ? i.farmerId : i.sellerId} /></div>;
const partyId = (i) => (i.mode === 'farmer' ? i.farmerId : i.sellerId);

/* ============ CUSTOMER ============ */
function Customer({ tab }) {
  const { t, lang } = useI18n(); const s = useStore(); const [sel, setSel] = useState(null);
  const mine = s.orders.filter((o) => o.userId === s.user.id); const active = mine.find((o) => o.id === sel) || mine[0];
  const subs = s.subs.filter((x) => x.userId === s.user.id);
  const spent = mine.reduce((a, o) => a + o.total, 0); const saved = mine.reduce((a, o) => a + o.discount, 0);
  const myMem = s.memberships.filter((m) => m.userId === s.user.id); const vault = vaultOf(s);
  const toReview = [...new Set(mine.filter((o) => getStage(o) >= 6).flatMap((o) => o.items.map(partyId)))];
  const nameOf = (id) => (id[0] === 'f' ? FARMERS : SELLERS).find((x) => x.id === id)?.name;
  const link = (id) => `/${id[0] === 'f' ? 'farmer' : 'seller'}/${id}`;
  if (tab === 'overview') return (<>
    <div className="kpis"><Stat icon="📦" label={t('Orders')} value={mine.length} /><Stat icon="💸" label={t('Total spent')} value={inr(spent)} /><Stat icon="🎁" label={t('Saved with coupons')} value={inr(saved)} tone="good" /><Stat icon="🌿" label={t('Green points')} value={s.points} sub={`${s.spins} ${t('spins')}`} /></div>
    <div className="dgrid"><Card title={t('Live order')}>{active ? <><p className="mono">{active.id} · {inr(active.total)}</p><OrderTimeline order={active} /></> : <Empty text={t('No orders yet')} />}</Card>
      <Card title={t('Rate your sellers')}>{toReview.length ? toReview.map((id) => <Link className="row-link" href={link(id)} key={id}><span>{id[0] === 'f' ? '🧑‍🌾' : '⭐'} {nameOf(id)} <RatingBadge id={id} label={false} link={false} /></span><small>{t('Write a review')} →</small></Link>) : <Empty text={t('Delivered orders can be reviewed here')} />}</Card></div></>);
  if (tab === 'orders') return (
    <div className="dgrid orders-grid"><Card title={t('Your orders')} className="olist">{mine.length === 0 && <Empty text={t('No orders yet')} />}{mine.map((o) => <button key={o.id} className={`orow ${active?.id === o.id ? 'on' : ''}`} onClick={() => setSel(o.id)}><div><b>{o.id}</b><small>{new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · {o.items.length} {t('items')}{o.items.some((i) => i.mode === 'farmer') ? ' · 🧑‍🌾' : ''}</small></div><div className="r"><b>{inr(o.total)}</b><StageChip order={o} /></div></button>)}</Card>
      {active && <Card title={`${t('Tracking')} · ${active.id}`}><OrderTimeline order={active} />
        <div className="items">{active.items.map((i, k) => { const p = s.products.find((x) => x.id === i.pid); return <div key={k} className="sum-line col"><div className="sl-top"><span>{p?.emoji} {lang === 'hi' && p ? p.hi : i.name} × {i.qty}</span><b>{inr(i.price * i.qty)}</b></div><ModeLine i={i} t={t} /></div>; })}
          <div className="sum"><span>{t('Payment')}</span><b>{active.payment.method} · {active.payment.status === 'pending' ? t('Payment pending') : active.payment.txn}</b></div>{active.discount > 0 && <div className="sum good"><span>{t('Discount')}</span><b>−{inr(active.discount)}</b></div>}<div className="sum total"><span>{t('Total')}</span><b>{inr(active.total)}</b></div></div>
        {getStage(active) >= 6 && <div className="row-btns">{[...new Set(active.items.map(partyId))].map((id) => <Link key={id} className="btn-sm sun" href={link(id)}>⭐ {t('Rate')} {nameOf(id)}</Link>)}</div>}</Card>}</div>);
  if (tab === 'subs') return (<Card title={t('My subscriptions')} right={<Link href="/subscribe" className="btn-sm sun">＋ {t('New subscription')}</Link>}>{subs.length === 0 && <Empty icon="🔁" text={t('No subscriptions yet — start one for daily milk & bread.')} />}
    {subs.map((x) => <div className="sub-row" key={x.id}><div><b>{x.id}</b><span className="muted"> · {x.items.map((i) => `${s.products.find((p) => p.id === i.pid)?.emoji}×${i.qty}`).join(' ')} · {x.durM} {t('mo')} · {inr(x.total)}</span></div>{x.mandate && <span className="mandate-chip" title={x.mandate.ref}>{x.mandate.revoked ? t('Mandate revoked') : `${x.mandate.type} · ${x.mandate.label}`}</span>}<span className={`chip ${x.status === 'active' ? 'ok' : x.status === 'paused' ? 'warn' : 'bad'}`}>{t(x.status)}</span>
      <div className="row-btns">{x.status === 'active' && <button className="btn-sm" onClick={() => s.setSubStatus(x.id, 'paused')}>{t('Pause')}</button>}{x.status === 'paused' && <button className="btn-sm" onClick={() => s.setSubStatus(x.id, 'active')}>{t('Resume')}</button>}{x.status !== 'cancelled' && <button className="btn-sm danger" onClick={() => s.setSubStatus(x.id, 'cancelled')}>{t('Cancel')}</button>}</div></div>)}</Card>);
  if (tab === 'rewards') return (<div className="dgrid"><Card title={t('Rewards')} right={<Link href="/rewards" className="btn-sm sun">{t('Play')} →</Link>}><div className="kpis two"><Stat icon="🌿" label={t('Green points')} value={s.points} /><Stat icon="🎡" label={t('Spins')} value={s.spins} /></div></Card>
    <Card title={t('My coupons')}>{s.coupons.filter((c) => s.myCoupons.includes(c.code)).map((c) => <div className="row-link" key={c.code}><b className="code">{c.code}</b><small>{c.label[lang]}</small></div>)}</Card></div>);
  return (<><div className="kpis two"><Stat icon="🏦" label={t('Vault balance')} value={inr(vault.balance)} tone="good" sub={t('Credited when a club misses its deadline')} /><Stat icon="🤝" label={t('Clubs joined')} value={myMem.filter(isLive).length} /></div>
    <div className="dgrid"><Card title={t('My Food Clubs')} right={<Link href="/clubs" className="btn-sm sun">{t('Browse clubs')}</Link>}>{myMem.length === 0 && <Empty icon="🤝" text={t('You have not joined any club yet.')} />}
      {myMem.map((m) => { const c = s.clubs.find((x) => x.id === m.clubId); const p = c && s.products.find((x) => x.id === c.pid); if (!c || !p) return null;
        return <div className="row-link" key={m.id}><span>{p.emoji} {c.title[lang]}</span><small>{inr(m.amount)} · {m.status === 'active' ? `${c.members}/${c.target} · ${t('Collecting')}` : m.status === 'confirmed' ? t('Unlocked') : m.status === 'credited' ? t('Credited to Vault') : t('Refunded')}</small></div>; })}
      {myMem.length > 0 && <Link href="/clubs" className="link">{t('Request refunds on the Clubs page')} →</Link>}</Card>
    <Card title={t('Vault history')}>{vault.history.length === 0 ? <Empty icon="🏦" text={t('No Vault activity yet.')} /> : <div className="vault-hist">{vault.history.map((h) => <div className="row-link" key={h.id}><span>{h.note}<small className="muted"> · {new Date(h.ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</small></span><b className={h.amount >= 0 ? 'pos' : 'neg'}>{h.amount >= 0 ? '+' : '−'}{inr(Math.abs(h.amount))}</b></div>)}</div>}</Card></div></>);
}

/* ============ SELLER ============ */
function Seller({ tab }) {
  const { t, lang } = useI18n(); const s = useStore(); const sid = s.user.sellerId; const me = SELLERS.find((x) => x.id === sid);
  const prods = s.products.filter((p) => p.seller === sid); const { rating, count } = useSellerRating(sid);
  const orders = s.orders.filter((o) => o.items.some((i) => i.sellerId === sid)); const rev = orders.reduce((a, o) => a + o.items.filter((i) => i.sellerId === sid).reduce((b, i) => b + i.price * i.qty, 0), 0);
  const [np, setNp] = useState({ en: '', price: '', unit: 'kg', cat: 'veg', stock: 50, emoji: '' });
  const add = () => { if (np.en.trim().length < 3 || !(+np.price > 0)) return s.notify(t('Enter a name and price'), 'err'); const p = CATS.find((c) => c.id === np.cat);
    s.addProduct({ en: np.en, hi: np.en, cat: np.cat, price: +np.price, unit: np.unit, emoji: np.emoji || p.emoji, seller: sid, origin: `${me.city}, ${me.state}`, tags: [], rating: 4.5, stock: Math.max(0, Math.floor(+np.stock) || 0), badge: 'New', featured: false }); setNp({ ...np, en: '', price: '', emoji: '' }); s.notify(t('Product listed')); };
  if (tab === 'overview') return (<>
    <div className="kpis"><Stat icon="💰" label={t('Revenue')} value={inr(rev)} tone="good" /><Stat icon="📦" label={t('Orders')} value={orders.length} /><Stat icon="🧺" label={t('Listings')} value={prods.length} /><Stat icon="⭐" label={t('Rating')} value={rating.toFixed(1)} sub={`${count} ${t('reviews')}`} /></div>
    <div className="dgrid"><Card title={t('Revenue (last 6 months, ₹)')}><LineChart data={[18200, 22400, 25100, 31800, 29400, 38600]} labels={['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov']} /></Card>
      <Card title={t('Low stock alerts')}>{prods.filter((p) => p.stock < 50).length ? prods.filter((p) => p.stock < 50).map((p) => <div className="row-link" key={p.id}><span>{p.emoji} {lang === 'hi' ? p.hi : p.en}</span><b className="bad-t">{p.stock} {t('left')}</b></div>) : <Empty text={t('All stocked up')} />}</Card></div></>);
  if (tab === 'products') return (<div className="dgrid"><Card title={t('Inventory')} className="wide"><div className="table-wrap"><table><thead><tr><th>{t('Product')}</th><th>{t('Price (₹)')}</th><th>{t('Stock')}</th><th /></tr></thead><tbody>{prods.map((p) => <tr key={p.id}><td>{p.emoji} {lang === 'hi' ? p.hi : p.en}<small className="muted"> / {p.unit}</small></td>
    <td><input className="mini" type="number" value={p.price} onChange={(e) => s.setPrice(p.id, +e.target.value)} /></td><td><div className="qty"><button onClick={() => s.setStock(p.id, p.stock - 10)}>−</button><span>{p.stock}</span><button onClick={() => s.setStock(p.id, p.stock + 10)}>+</button></div></td><td><button className="btn-sm danger" onClick={() => s.removeProduct(p.id)}>{t('Delist')}</button></td></tr>)}</tbody></table></div></Card>
    <Card title={t('Add a listing')}><div className="form-grid"><label>{t('Name')}<input value={np.en} onChange={(e) => setNp({ ...np, en: e.target.value })} placeholder="e.g. Organic Jaggery" /></label><label>{t('Price (₹)')}<input type="number" value={np.price} onChange={(e) => setNp({ ...np, price: e.target.value })} /></label>
      <label>{t('Unit')}<select value={np.unit} onChange={(e) => setNp({ ...np, unit: e.target.value })}>{['kg', '500 g', 'litre', 'dozen', 'pc', 'bunch'].map((u) => <option key={u}>{u}</option>)}</select></label><label>{t('Category')}<select value={np.cat} onChange={(e) => setNp({ ...np, cat: e.target.value })}>{CATS.map((c) => <option key={c.id} value={c.id}>{c.en}</option>)}</select></label><label>{t('Stock')}<input type="number" value={np.stock} onChange={(e) => setNp({ ...np, stock: e.target.value })} /></label></div>
      <p className="muted small" style={{ marginTop: 14 }}>{t('Cover image')}: <b style={{ fontSize: '1.6rem' }}>{np.emoji || CATS.find((c) => c.id === np.cat)?.emoji}</b> {!np.emoji && <span>({t('default for category — pick one below')})</span>}</p>
      <div className="gal" data-lenis-prevent>{GALLERY.map((grp) => <div key={grp.g}><small className="muted">{grp.g}</small><div className="gal-row">{grp.items.map((e) => <button type="button" key={e} className={np.emoji === e ? 'on' : ''} aria-pressed={np.emoji === e} onClick={() => setNp({ ...np, emoji: np.emoji === e ? '' : e })}>{e}</button>)}</div></div>)}</div>
      <button className="btn btn-dark" onClick={add}><span className="btn-fill" /><span className="btn-txt">{t('List product')}</span></button></Card></div>);
  if (tab === 'orders') return (<Card title={t('Orders for your products')}><div className="table-wrap"><table><thead><tr><th>{t('Order')}</th><th>{t('Items')}</th><th>{t('City')}</th><th>{t('Status')}</th><th /></tr></thead><tbody>{orders.map((o) => <tr key={o.id}><td><b>{o.id}</b></td><td>{o.items.filter((i) => i.sellerId === sid).map((i) => `${i.name} ×${i.qty}`).join(', ')}</td><td>{o.city}</td><td><StageChip order={o} /></td><td>{getStage(o) < 6 && <button className="btn-sm" onClick={() => advanceStage(s, o)}>{t('Advance stage')}</button>}</td></tr>)}</tbody></table></div></Card>);
  return <ReviewsPanel id={sid} />;
}

/* ============ FARMER ============ */
function Farmer({ tab }) {
  const { t, lang } = useI18n(); const s = useStore(); const me = FARMERS.find((f) => f.id === s.user.farmerId) || FARMERS[0];
  const [h, setH] = useState({ crop: '', qty: '', price: '', loc: `${me.village}, ${me.state}`, status: 'Ready' });
  const pend = s.requests.filter((r) => r.status === 'pending'); const acc = s.requests.filter((r) => r.status === 'accepted');
  const myOffers = s.products.filter((p) => s.offers[p.id]?.fid === me.id);
  const direct = s.orders.filter((o) => o.items.some((i) => i.farmerId === me.id)); const { rating, count } = useSellerRating(me.id);
  const add = () => { if (h.crop.trim().length < 2 || !(+h.qty > 0) || !(+h.price > 0)) return s.notify(t('Fill crop, quantity and price'), 'err'); s.addHarvest({ ...h, qty: +h.qty, price: +h.price }); setH({ ...h, crop: '', qty: '', price: '' }); s.notify(t('Harvest listed for buyers')); };
  const mineQty = (o) => o.items.filter((i) => i.farmerId === me.id);
  if (tab === 'overview') return (<>
    <div className="kpis"><Stat icon="🌾" label={t('Listed harvest')} value={`${s.harvests.reduce((a, x) => a + x.qty, 0).toLocaleString('en-IN')} kg`} /><Stat icon="🚜" label={t('Direct customer orders')} value={direct.length} tone="good" /><Stat icon="🤝" label={t('Wholesale requests')} value={pend.length} tone="warn" /><Stat icon="⭐" label={t('Rating')} value={rating.toFixed(1)} sub={`${count} ${t('reviews')}`} /></div>
    <Card title={t('Mandi prices today (₹ / quintal, indicative)')}><div className="mandi">{MANDI.map((m) => <div key={m.crop}><span>{m.crop}</span><b>{inr(m.price)}</b><em className={m.ch >= 0 ? 'up' : 'down'}>{m.ch >= 0 ? '▲' : '▼'} {Math.abs(m.ch)}%</em></div>)}</div></Card></>);
  if (tab === 'crops') return (<div className="dgrid"><Card title={t('Direct-sale offers (with MOQ)')} className="wide"><p className="muted small">{t('Customers can buy these straight from you. Set your price and the minimum order quantity (MOQ) — changes show instantly in the shop.')}</p>
    <div className="table-wrap"><table><thead><tr><th>{t('Product')}</th><th>{t('Retail price')}</th><th>{t('Your price (₹)')}</th><th>{t('MOQ')}</th><th>{t('Active')}</th></tr></thead><tbody>{myOffers.map((p) => { const o = s.offers[p.id]; return <tr key={p.id}><td>{p.emoji} {lang === 'hi' ? p.hi : p.en}<small className="muted"> / {p.unit}</small></td><td>{inr(p.price)}</td>
      <td><input className="mini" type="number" value={o.price} onChange={(e) => s.setOffer(p.id, { price: Math.max(1, +e.target.value) })} /></td><td><input className="mini" type="number" value={o.moq} onChange={(e) => s.setOffer(p.id, { moq: Math.max(1, +e.target.value) })} /></td>
      <td><button className={`btn-sm ${o.active ? 'sun' : ''}`} onClick={() => s.setOffer(p.id, { active: !o.active })}>{o.active ? t('Live') : t('Paused')}</button></td></tr>; })}</tbody></table></div></Card>
    <Card title={t('My harvests')}><div className="table-wrap"><table><thead><tr><th>{t('Crop')}</th><th>{t('Quantity')}</th><th>{t('Price / kg')}</th><th>{t('Status')}</th></tr></thead><tbody>{s.harvests.map((x) => <tr key={x.id}><td><b>{x.crop}</b></td><td>{x.qty.toLocaleString('en-IN')} kg</td><td>{inr(x.price)}</td><td><span className={`chip ${x.status === 'Ready' ? 'ok' : 'warn'}`}>{t(x.status)}</span></td></tr>)}</tbody></table></div></Card>
    <Card title={t('List a new harvest')}><div className="form-grid"><label>{t('Crop')}<input value={h.crop} onChange={(e) => setH({ ...h, crop: e.target.value })} placeholder="e.g. Basmati Paddy" /></label><label>{t('Quantity (kg)')}<input type="number" value={h.qty} onChange={(e) => setH({ ...h, qty: e.target.value })} /></label><label>{t('Price / kg (₹)')}<input type="number" value={h.price} onChange={(e) => setH({ ...h, price: e.target.value })} /></label><label>{t('Status')}<select value={h.status} onChange={(e) => setH({ ...h, status: e.target.value })}><option>Ready</option><option>Harvesting</option></select></label></div><button className="btn btn-dark" onClick={add}><span className="btn-fill" /><span className="btn-txt">{t('Publish to buyers')}</span></button></Card></div>);
  if (tab === 'buyers') return (<Card title={t('Wholesale requests')}>{s.requests.map((r) => <div className="req" key={r.id}><div><b>{r.buyer}</b><small className="muted"> · {r.city}</small><p>{r.crop} · {r.qty} kg · {t('offer')} <b>{inr(r.offer)}/kg</b> = {inr(r.offer * r.qty)}</p></div>
    {r.status === 'pending' ? <div className="row-btns"><button className="btn-sm sun" onClick={() => { s.respondRequest(r.id, 'accepted'); s.notify(t('Request accepted')); }}>{t('Accept')}</button><button className="btn-sm danger" onClick={() => s.respondRequest(r.id, 'declined')}>{t('Decline')}</button></div> : <span className={`chip ${r.status === 'accepted' ? 'ok' : 'bad'}`}>{t(r.status)}</span>}</div>)}</Card>);
  if (tab === 'orders') return (<><Card title={t('Direct orders from customers')}>{direct.length === 0 && <Empty text={t('No direct orders yet — customers buy from you via the Farmer-direct mode.')} />}
    <div className="table-wrap">{direct.length > 0 && <table><thead><tr><th>{t('Order')}</th><th>{t('Buyer')}</th><th>{t('Items (MOQ)')}</th><th>{t('Ship to')}</th><th>{t('Status')}</th><th /></tr></thead><tbody>{direct.map((o) => <tr key={o.id}><td><b>{o.id}</b></td><td>{s.users.find((u) => u.id === o.userId)?.name || s.user.name}</td>
      <td>{mineQty(o).map((i) => `${i.name} × ${i.qty} (MOQ ${i.moq})`).join(', ')}<small className="muted"> · {inr(mineQty(o).reduce((a, i) => a + i.price * i.qty, 0))}</small></td><td>{o.city}</td><td><StageChip order={o} /></td><td>{getStage(o) < 6 && <button className="btn-sm" onClick={() => advanceStage(s, o)}>{t('Advance stage')}</button>}</td></tr>)}</tbody></table>}</div></Card>
    <Card title={t('Accepted wholesale orders')}>{acc.length === 0 && <Empty text={t('Accept a buyer request to start tracking.')} />}{acc.map((r) => { return <div className="req col" key={r.id}><div><b>{r.buyer}</b><small className="muted"> · {r.crop} · {r.qty} kg · {inr(r.offer * r.qty)}</small></div><OrderTimeline order={{ id: r.id, live: false, stage: r.stage || 0 }} onAdvance={() => s.advanceRequest(r.id)} /></div>; })}</Card></>);
  return <ReviewsPanel id={me.id} />;
}

/* ============ ADMIN ============ */
function Admin({ tab }) {
  const { t, lang } = useI18n(); const s = useStore(); const [f, setF] = useState({ code: '', type: 'percent', value: 10, min: 499, max: 200 }); const [role, setRole] = useState('all');
  const gmv = s.orders.reduce((a, o) => a + o.total, 0); const catRev = useMemo(() => CATS.map((c, i) => ({ l: lang === 'hi' ? c.hi : c.en, v: s.orders.flatMap((o) => o.items).filter((i) => s.products.find((p) => p.id === i.pid)?.cat === c.id).reduce((a, i) => a + i.price * i.qty, 0) + 300 + i * 40, c: ['#2F6B45', '#F2A93B', '#D9482B', '#8DBE6E', '#C48A52', '#4B1F6F', '#7FB2C9', '#CFA06A'][i] })), [s.orders, s.products, lang]);
  const create = () => { const code = f.code.trim().toUpperCase(); if (code.length < 4 || s.coupons.some((c) => c.code === code)) return s.notify(t('Enter a unique code (min 4 chars)'), 'err');
    s.createCoupon({ code, type: f.type, value: +f.value, min: +f.min, max: +f.max, label: { en: f.type === 'percent' ? `${f.value}% off (min ₹${f.min})` : f.type === 'flat' ? `₹${f.value} off (min ₹${f.min})` : 'Free delivery', hi: f.type === 'percent' ? `${f.value}% छूट (न्यूनतम ₹${f.min})` : f.type === 'flat' ? `₹${f.value} की छूट (न्यूनतम ₹${f.min})` : 'मुफ़्त डिलीवरी' } }); setF({ ...f, code: '' }); s.notify(t('Coupon created')); };
  if (tab === 'overview') return (<>
    <div className="kpis"><Stat icon="💰" label={t('Gross sales')} value={inr(gmv)} tone="good" /><Stat icon="📦" label={t('Orders')} value={s.orders.length} /><Stat icon="👥" label={t('Users')} value={s.users.length} /><Stat icon="🏪" label={t('Active sellers')} value={SELLERS.length} /></div>
    <div className="dgrid"><Card title={t('Sales trend (₹)')}><LineChart data={[84000, 96500, 110200, 128900, 141300, 168700]} labels={['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov']} /></Card><Card title={t('Sales by category')}><Donut parts={catRev} /></Card></div>
    <Card title={t('Plastic avoided')}><EcoCounter /></Card></>);
  if (tab === 'users') return (<Card title={t('Users')} right={<select value={role} onChange={(e) => setRole(e.target.value)}><option value="all">{t('All roles')}</option>{['customer', 'seller', 'farmer'].map((r) => <option key={r} value={r}>{t(r)}</option>)}</select>}><div className="table-wrap"><table><thead><tr><th>{t('Name')}</th><th>{t('Role')}</th><th>{t('City')}</th><th>{t('Status')}</th><th /></tr></thead><tbody>{s.users.filter((u) => role === 'all' || u.role === role).map((u) => <tr key={u.id}><td><b>{u.name}</b><small className="muted"> {u.email}</small></td><td>{t(u.role)}</td><td>{u.city}</td><td><span className={`chip ${u.status === 'active' ? 'ok' : u.status === 'pending' ? 'warn' : 'bad'}`}>{t(u.status)}</span></td>
    <td className="row-btns">{u.status === 'pending' && <button className="btn-sm sun" onClick={() => s.setUserStatus(u.id, 'active')}>{t('Approve')}</button>}{u.status === 'active' && <button className="btn-sm danger" onClick={() => s.setUserStatus(u.id, 'suspended')}>{t('Suspend')}</button>}{u.status === 'suspended' && <button className="btn-sm" onClick={() => s.setUserStatus(u.id, 'active')}>{t('Restore')}</button>}</td></tr>)}</tbody></table></div></Card>);
  if (tab === 'catalog') return (<div className="dgrid"><Card title={t('Sellers')}>{SELLERS.map((x) => <div className="row-link" key={x.id}><span>🏪 <b>{x.name}</b> <small className="muted">{x.city}, {x.state}</small></span><b>{x.rating} ★</b></div>)}</Card>
    <Card title={t('Products')}><div className="scroll-box" data-lenis-prevent>{s.products.map((p) => <div className="row-link" key={p.id}><span>{p.emoji} {lang === 'hi' ? p.hi : p.en}</span><div className="row-btns"><button className={`btn-sm ${p.featured ? 'sun' : ''}`} onClick={() => s.toggleFeatured(p.id)}>{p.featured ? '★' : '☆'} {t('Feature')}</button><button className="btn-sm danger" onClick={() => s.removeProduct(p.id)}>{t('Remove')}</button></div></div>)}</div></Card></div>);
  if (tab === 'orders') return (<Card title={t('All orders')}><div className="table-wrap"><table><thead><tr><th>{t('Order')}</th><th>{t('Customer')}</th><th>{t('City')}</th><th>{t('Total')}</th><th>{t('Status')}</th><th /></tr></thead><tbody>{s.orders.map((o) => <tr key={o.id}><td><b>{o.id}</b></td><td>{s.users.find((u) => u.id === o.userId)?.name || s.user.name}</td><td>{o.city}</td><td>{inr(o.total)}</td><td><StageChip order={o} /></td><td>{getStage(o) < 6 && <button className="btn-sm" onClick={() => advanceStage(s, o)}>{t('Advance')}</button>}</td></tr>)}</tbody></table></div></Card>);
  if (tab === 'coupons') return (<div className="dgrid"><Card title={t('Promo coupons')} className="wide"><div className="table-wrap"><table><thead><tr><th>{t('Code')}</th><th>{t('Offer')}</th><th>{t('Used')}</th><th>{t('Status')}</th><th /></tr></thead><tbody>{s.coupons.map((c) => <tr key={c.code}><td><b className="code">{c.code}</b></td><td>{c.label[lang]}</td><td>{c.uses}</td><td><span className={`chip ${c.active ? 'ok' : 'bad'}`}>{c.active ? t('active') : t('inactive')}</span></td><td className="row-btns"><button className="btn-sm" onClick={() => s.toggleCoupon(c.code)}>{c.active ? t('Disable') : t('Enable')}</button><button className="btn-sm sun" onClick={() => s.notify(t('Sent {code} to {n} customers', { code: c.code, n: s.users.filter((u) => u.role === 'customer').length * 41 }))}>{t('Distribute')}</button></td></tr>)}</tbody></table></div></Card>
    <Card title={t('Generate coupon')}><div className="form-grid"><label>{t('Code')}<input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} placeholder="HARVEST15" /></label><label>{t('Type')}<select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="percent">{t('Percentage')}</option><option value="flat">{t('Fixed amount')}</option><option value="ship">{t('Free delivery')}</option></select></label>
      {f.type !== 'ship' && <label>{t('Value')}<input type="number" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} /></label>}<label>{t('Min order (₹)')}<input type="number" value={f.min} onChange={(e) => setF({ ...f, min: e.target.value })} /></label>{f.type === 'percent' && <label>{t('Max discount (₹)')}<input type="number" value={f.max} onChange={(e) => setF({ ...f, max: e.target.value })} /></label>}</div>
      <button className="btn btn-dark" onClick={create}><span className="btn-fill" /><span className="btn-txt">{t('Create coupon')}</span></button></Card></div>);
  const top = s.products.slice(0, 6); const cities = ['Delhi', 'Mumbai', 'Bengaluru', 'Chandigarh', 'Pune', 'Jalandhar'];
  return (<div className="dgrid"><Card title={t('Top products (units sold)')}><BarChart data={[142, 128, 117, 96, 88, 71]} labels={top.map((p) => p.emoji)} /></Card><Card title={t('Orders by city')}><BarChart data={[320, 290, 260, 180, 150, 140]} labels={cities.map((c) => c.slice(0, 3))} color="var(--moss)" /></Card></div>);
}

const TABS = {
  customer: [['overview', 'Overview', '🏡'], ['orders', 'Orders & Tracking', '📦'], ['subs', 'Subscriptions', '🔁'], ['rewards', 'Rewards & Coupons', '🎁'], ['clubs', 'My Clubs', '🤝']],
  seller: [['overview', 'Overview', '🏡'], ['products', 'Products & Inventory', '🧺'], ['orders', 'Orders', '📦'], ['reviews', 'Ratings & Reviews', '⭐']],
  farmer: [['overview', 'Overview', '🏡'], ['crops', 'Harvests & Direct Offers', '🌾'], ['orders', 'Direct Orders', '📦'], ['buyers', 'Wholesale Requests', '🤝'], ['reviews', 'Ratings & Reviews', '⭐']],
  admin: [['overview', 'Overview', '🏡'], ['users', 'Users', '👥'], ['catalog', 'Sellers & Products', '🏪'], ['orders', 'Orders', '📦'], ['coupons', 'Coupons', '🎟️'], ['analytics', 'Analytics', '📈']],
};
const VIEW = { customer: Customer, seller: Seller, farmer: Farmer, admin: Admin };

export default function Dashboard() {
  const { t } = useI18n(); const { user, hydrated, logout, resetDemo } = useStore(); const [tab, setTab] = useState('overview'); const router = useRouter();
  useEffect(() => { if (hydrated && !user) router.replace('/auth'); }, [hydrated, user, router]);
  useEffect(() => { document.querySelectorAll('.table-wrap table').forEach((tb) => { const heads = [...tb.querySelectorAll('thead th')].map((h) => h.textContent); tb.querySelectorAll('tbody tr').forEach((tr) => [...tr.children].forEach((td, i) => { if (heads[i]) td.setAttribute('data-label', heads[i]); })); }); }); // mobile card layout labels
  if (!hydrated) return <PageFallback />;
  if (!user) return null;
  const View = VIEW[user.role]; const tabs = TABS[user.role];
  return (
    <div className="page wrap dash">
      <aside className="dash-side">
        <div className="who"><span className="seller-avatar sm">{user.name[0]}</span><div><b>{user.name}</b><small className="mono">{t(user.role)} · {user.city}</small></div></div>
        <nav>{tabs.map(([id, label, icon]) => <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)} data-cursor="hover"><span>{icon}</span>{t(label)}</button>)}</nav>
        <div className="side-foot"><button className="link" onClick={() => { logout(); router.push('/'); }}>{t('Sign out')}</button><button className="link tiny" onClick={resetDemo}>{t('Reset demo data')}</button></div>
      </aside>
      <main className="dash-main">
        <header className="dash-head"><p className="eyebrow">{t(user.role)} {t('dashboard')}</p><h1 className="h2">{t('Namaste')}, {user.name.split(' ')[0]} 🙏</h1></header>
        {(user.role === 'seller' || user.role === 'farmer') && <RatingBanner id={user.role === 'seller' ? user.sellerId : user.farmerId || 'f1'} />}
        <AnimatePresence mode="wait"><motion.div key={user.role + tab} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}><View tab={tab} /></motion.div></AnimatePresence>
      </main>
    </div>
  );
}
export { VIEW, TABS };
