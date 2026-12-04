'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { shallow } from 'zustand/shallow';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore, inr, useNow, isLive, vaultOf } from '../store';
import { useI18n } from '../i18n';
import { Words, Confetti, RefundModal, useReveals } from '../components/ui';
import LocationPicker from '../components/LocationPicker';
import { CAT_STYLE, FARMERS } from '../data/catalog';

const fmtDateTime = (ts) => new Date(ts).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const fmtLeft = (ms) => { const m = Math.max(0, Math.floor(ms / 60000)); const d = Math.floor(m / 1440); const h = Math.floor((m % 1440) / 60); return d ? `${d}d ${h}h` : h ? `${h}h ${m % 60}m` : `${m}m`; };
const toLocalInput = (ms) => {
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const REGION_CLUSTERS = [
  ['jalandhar', 'phagwara', 'kapurthala', 'kartarpur', 'nakodar', 'goraya', 'adampur'],
  ['chandigarh', 'mohali', 'panchkula', 'kharar', 'zirakpur'],
  ['delhi', 'new delhi', 'noida', 'gurugram', 'gurgaon', 'faridabad', 'ghaziabad', 'hauz khas', 'dwarka'],
  ['mumbai', 'bandra', 'andheri', 'thane', 'navi mumbai', 'dadar'],
  ['pune', 'kothrud', 'pimpri', 'chinchwad', 'baner'],
  ['bengaluru', 'bangalore', 'koramangala', 'indiranagar', 'jayanagar', 'whitefield'],
];

const classifyArea = (area, userCity) => {
  const a = String(area || '').toLowerCase();
  const c = String(userCity || '').trim().toLowerCase();
  if (!c) return 'none';
  if (a.includes(c)) return 'local';
  const cluster = REGION_CLUSTERS.find((grp) => grp.some((x) => c.includes(x) || x === c));
  if (cluster && cluster.some((x) => a.includes(x))) return 'nearby';
  return 'away';
};

export default function Clubs() {
  const { t, lang, L } = useI18n(); const router = useRouter(); const root = useRef(); const now = useNow(30000);
  const { clubs, products, offers, farmers, memberships, joinClub, refundMembership, settleClubs, user, notify, addToCart, createClub, deleteClub, setCartOpen, vault } = useStore((x) => ({
    clubs: x.clubs, products: x.products, offers: x.offers, farmers: x.farmers, memberships: x.memberships,
    joinClub: x.joinClub, refundMembership: x.refundMembership, settleClubs: x.settleClubs, user: x.user,
    notify: x.notify, addToCart: x.addToCart, createClub: x.createClub, deleteClub: x.deleteClub, setCartOpen: x.setCartOpen, vault: vaultOf(x),
  }), shallow);

  const [open, setOpen] = useState(false);
  const [boom, setBoom] = useState(0);
  const [refundFor, setRefundFor] = useState(null);
  const [deleteFor, setDeleteFor] = useState(null);
  const [delBusy, setDelBusy] = useState(false);
  const [awayWarn, setAwayWarn] = useState(null);
  const [scope, setScope] = useState('auto');
  const [f, setF] = useState({ pid: '', area: '', qtyPerMember: '1', target: '10', closesAt: '' });

  useReveals(root, [lang, scope]);
  useEffect(() => { settleClubs(); }, [now]); // eslint-disable-line

  const userCity = user?.city?.trim() || '';
  const allFarmers = farmers.length ? farmers : FARMERS;

  const farmerItems = useMemo(() => {
    const items = [];
    for (const p of products) {
      const offer = offers?.[p.id];
      const directFarmer = p.seller?.startsWith('f') ? allFarmers.find((fm) => fm.id === p.seller) : null;
      if (offer && offer.active !== false && offer.stock > 0) {
        const farmer = allFarmers.find((fm) => fm.id === offer.farmerId) || directFarmer;
        items.push({
          p, offer, farmer,
          farmerName: farmer?.name || t('Partner farmer'),
          farmerLoc: farmer ? `${farmer.village}${farmer.state ? `, ${farmer.state}` : ''}` : p.origin,
          bulkPrice: offer.price,
          moq: Math.max(1, Number(offer.moq) || 1),
          availStock: Math.max(0, Number(offer.stock) || 0),
        });
      } else if (directFarmer && p.stock > 0) {
        items.push({
          p, offer: null, farmer: directFarmer,
          farmerName: directFarmer.name,
          farmerLoc: `${directFarmer.village}${directFarmer.state ? `, ${directFarmer.state}` : ''}`,
          bulkPrice: p.price,
          moq: 10,
          availStock: Math.max(0, Number(p.stock) || 0),
        });
      }
    }
    return items.sort((a, b) => {
      const aLocal = userCity && classifyArea(a.farmerLoc, userCity) !== 'away' ? 0 : 1;
      const bLocal = userCity && classifyArea(b.farmerLoc, userCity) !== 'away' ? 0 : 1;
      return aLocal - bLocal || a.p.en.localeCompare(b.p.en);
    });
  }, [products, offers, allFarmers, userCity, t]);

  const need = () => { if (!user) { router.push('/auth?next=/clubs'); return false; } return true; };
  const mine = (cid) => memberships.find((m) => m.clubId === cid && m.userId === user?.id);

  const performJoin = async (c) => {
    const res = await joinClub(c.id);
    if (res.ok) { notify(t('Payment received — you joined the club!')); if (res.filled) setBoom((b) => b + 1); }
    else if (res.cancelled) notify(t('Payment failed — you were not added to the club'), 'err');
  };

  const startJoin = (c) => {
    if (!need()) return;
    if (userCity && classifyArea(c.area, userCity) === 'away') { setAwayWarn(c); return; }
    performJoin(c);
  };

  const applyItemDefaults = (item, qty = 1, areaOverride = null, closeOverride = null) => {
    const q = Math.max(1, parseInt(qty, 10) || 1);
    const minTarget = Math.max(2, Math.ceil(item.moq / q));
    setF((prev) => ({
      ...prev,
      pid: item.p.id,
      area: areaOverride !== null ? areaOverride : (prev.area || userCity || ''),
      qtyPerMember: String(q),
      target: String(minTarget),
      closesAt: closeOverride || prev.closesAt || toLocalInput(Date.now() + 7 * 86400 * 1000),
    }));
  };

  const openCreate = () => {
    if (!need()) return;
    if (!farmerItems.length) return notify(t('No active farmer bulk offers available right now'), 'err');
    const def = farmerItems.find((x) => x.p.id === f.pid) || farmerItems[0];
    applyItemDefaults(def, 1, userCity || f.area || '', toLocalInput(Date.now() + 7 * 86400 * 1000));
    setOpen(true);
  };

  const selectedItem = farmerItems.find((x) => x.p.id === f.pid) || farmerItems[0] || null;
  const qtyVal = /^\d+$/.test(String(f.qtyPerMember).trim()) ? parseInt(f.qtyPerMember, 10) : 0;
  const targetVal = /^\d+$/.test(String(f.target).trim()) ? parseInt(f.target, 10) : 0;
  const pooledQty = qtyVal > 0 && targetVal > 0 ? qtyVal * targetVal : 0;
  const closeMs = f.closesAt ? new Date(f.closesAt).getTime() : 0;
  const closeValid = !Number.isNaN(closeMs) && closeMs >= now + 30 * 60 * 1000 && closeMs <= now + 30 * 86400 * 1000;
  const moqMet = Boolean(selectedItem && pooledQty >= selectedItem.moq);
  const withinStock = Boolean(selectedItem && (selectedItem.availStock <= 0 || pooledQty <= selectedItem.availStock));
  const memberSharePrice = selectedItem ? Math.round(selectedItem.bulkPrice * Math.max(1, qtyVal)) : 0;
  const totalPoolValue = selectedItem ? Math.round(selectedItem.bulkPrice * pooledQty) : 0;
  const canCreate = Boolean(selectedItem && f.area.trim().length >= 3 && qtyVal >= 1 && qtyVal <= 50 && targetVal >= 2 && targetVal <= 500 && moqMet && withinStock && closeValid);

  const create = async () => {
    if (!need()) return;
    if (f.area.trim().length < 3) return notify(t('Add your locality, e.g. Model Town, Jalandhar'), 'err');
    if (!selectedItem) return notify(t('Select a farmer produce item'), 'err');
    if (!(qtyVal >= 1 && qtyVal <= 50)) return notify(t('Quantity per member must be a whole number from 1 to 50'), 'err');
    if (!(targetVal >= 2 && targetVal <= 500)) return notify(t('Members needed must be a whole number from 2 to 500'), 'err');
    if (!moqMet) return notify(t('Total pool ({pooled}) must meet the farmer MOQ ({moq})', { pooled: pooledQty, moq: `${selectedItem.moq} ${selectedItem.p.unit}` }), 'err');
    if (!withinStock) return notify(t('Requested pool exceeds farmer available stock ({n})', { n: `${selectedItem.availStock} ${selectedItem.p.unit}` }), 'err');
    if (!closeValid) return notify(t('Closing date & time must be between 30 minutes and 30 days from now'), 'err');

    const id = await createClub({
      pid: selectedItem.p.id,
      title: { en: `${selectedItem.p.en} Club`, hi: `${selectedItem.p.hi} क्लब` },
      area: f.area.trim(),
      target: targetVal,
      price: memberSharePrice,
      closesAt: new Date(f.closesAt).toISOString(),
      qtyPerMember: qtyVal,
      enforceMoq: true,
    });
    if (!id) return;
    setOpen(false);
    notify(t('Your Food Club is live — pay to take your place as host'));
    performJoin({ id });
  };

  const confirmDelete = async () => {
    if (!deleteFor || delBusy) return;
    setDelBusy(true);
    const r = await deleteClub(deleteFor.id);
    setDelBusy(false);
    if (!r.ok) return notify(t(r.error || 'Could not delete club'), 'err');
    setDeleteFor(null);
    notify(r.refunded ? t('Club deleted and your payment was refunded') : t('Food Club deleted'));
  };

  const buy = (c) => {
    const qty = c.qtyPerMember || 1;
    const perUnit = Math.round(c.price / qty);
    const r = addToCart(c.pid, qty, { clubId: c.id, price: perUnit });
    if (!r.ok) return notify(t(r.msg), 'err');
    setCartOpen(true);
  };

  const orderedClubs = useMemo(() => {
    return [...clubs].sort((a, b) => {
      const aEnded = a.status === 'failed' || a.status === 'success' || now >= a.closesAt;
      const bEnded = b.status === 'failed' || b.status === 'success' || now >= b.closesAt;
      if (aEnded !== bEnded) return aEnded ? 1 : -1;
      const aAway = userCity && classifyArea(a.area, userCity) === 'away' ? 1 : 0;
      const bAway = userCity && classifyArea(b.area, userCity) === 'away' ? 1 : 0;
      if (aAway !== bAway) return aAway - bAway;
      return (b.createdAt || 0) - (a.createdAt || 0) || a.id.localeCompare(b.id);
    });
  }, [clubs, userCity, now]);

  const localClubs = useMemo(() => orderedClubs.filter((c) => userCity && classifyArea(c.area, userCity) !== 'away'), [orderedClubs, userCity]);
  const awayClubs = useMemo(() => orderedClubs.filter((c) => !userCity || classifyArea(c.area, userCity) === 'away'), [orderedClubs, userCity]);
  const joinedClubs = useMemo(() => orderedClubs.filter((c) => mine(c.id)), [orderedClubs, memberships, user]); // eslint-disable-line

  const activeScope = scope === 'auto' ? (userCity && localClubs.length > 0 ? 'near' : 'all') : scope;
  const visibleClubs = activeScope === 'near' ? localClubs : activeScope === 'away' ? awayClubs : activeScope === 'joined' ? joinedClubs : orderedClubs;

  return (
    <div ref={root} className="page wrap">
      <Confetti run={boom} />
      <header className="page-head">
        <p className="eyebrow">{t('Community buying')}</p>
        <Words as="h1" className="h1" text={t('Food Clubs')} />
        <p className="lead" data-reveal>{t('Neighbours pool their orders to meet a farmer’s minimum bulk quantity (MOQ). When the club hits its target before the deadline, everyone gets farm-gate bulk pricing — otherwise your payment goes to your Vault.')}</p>
        <button className="btn btn-dark" onClick={openCreate} data-cursor="hover" data-reveal><span className="btn-fill" /><span className="btn-txt">＋ {t('Start a Food Club')}</span></button>
      </header>

      <div className="how" data-reveal>{['Pick a farmer bulk club in your area and pay your share', 'Invite neighbours so pooled kgs meet the farmer MOQ', 'Goal met before deadline → harvest ships at bulk price; otherwise money goes to your Vault'].map((x, i) => <div key={i}><b>{i + 1}</b><span>{t(x)}</span></div>)}</div>

      {user && <div className="vault-bar" data-reveal><span>🏦</span><div><small className="mono">{t('Your Vault')}</small><b>{inr(vault.balance)}</b></div><Link href="/dashboard?tab=clubs" className="link">{t('Vault history & refunds')} →</Link></div>}

      <div className="club-filter-bar" data-reveal>
        <div className="pills">
          {userCity && <button type="button" className={activeScope === 'near' ? 'on' : ''} onClick={() => setScope('near')}>📍 {t('Near')} {userCity} ({localClubs.length})</button>}
          <button type="button" className={activeScope === 'all' ? 'on' : ''} onClick={() => setScope('all')}>🇮🇳 {t('All India')} ({orderedClubs.length})</button>
          {userCity && <button type="button" className={activeScope === 'away' ? 'on' : ''} onClick={() => setScope('away')}>🌐 {t('Other regions')} ({awayClubs.length})</button>}
          {user && <button type="button" className={activeScope === 'joined' ? 'on' : ''} onClick={() => setScope('joined')}>🤝 {t('My clubs')} ({joinedClubs.length})</button>}
        </div>
        {userCity && activeScope === 'near' && awayClubs.length > 0 && (
          <p className="muted small">{t('Showing neighbourhood clubs near')} <b>{userCity}</b>. <button type="button" className="link" onClick={() => setScope('all')}>{t('Browse all regions')} ({orderedClubs.length})</button></p>
        )}
      </div>

      {visibleClubs.length === 0 ? (
        <div className="dcard center" style={{ padding: 40, marginTop: 18 }}>
          <p className="muted">{activeScope === 'near' ? t('No active Food Clubs in your neighbourhood yet — start one with your neighbours!') : t('No Food Clubs match this filter.')}</p>
          {activeScope === 'near' && <div className="row-btns" style={{ justifyContent: 'center', marginTop: 14 }}><button type="button" className="btn btn-dark" onClick={openCreate}><span className="btn-fill" /><span className="btn-txt">＋ {t('Start a Food Club')}</span></button><button type="button" className="btn-sm" onClick={() => setScope('all')}>{t('View all India clubs')}</button></div>}
        </div>
      ) : (
        <div className="grid3 clubs">
          {visibleClubs.map((c) => {
            const p = products.find((x) => x.id === c.pid); if (!p) return null;
            const offer = offers?.[c.pid];
            const farmer = allFarmers.find((fm) => fm.id === (c.farmerId || offer?.farmerId || (p.seller?.startsWith('f') ? p.seller : null)));
            const qty = c.qtyPerMember || 1;
            const moq = c.moq || offer?.moq || null;
            const pct = Math.min(100, (c.members / c.target) * 100);
            const m = mine(c.id); const live = m && isLive(m); const failed = c.status === 'failed'; const ended = failed || c.status === 'success' || now >= c.closesAt; const full = c.members >= c.target;
            const unlocked = full && !failed; const [c1, c2] = CAT_STYLE[p.cat]; const left = c.closesAt - now;
            const reg = classifyArea(c.area, userCity);
            const retailCompare = p.price * qty;
            const savePct = Math.max(0, Math.round((1 - c.price / retailCompare) * 100));
            const canDelete = Boolean(user && c.status !== 'success' && (c.hostUserId === user.id || user.role === 'admin'));
            return (
              <article className={`club ${unlocked ? 'unlocked' : ''} ${failed ? 'failed' : ''} ${reg === 'away' ? 'away' : ''}`} key={c.id}>
                <div className="club-art" style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}>
                  <span>{p.emoji}</span>
                  {reg === 'local' && <b className="reg-badge local">📍 {t('In your area')}</b>}
                  {reg === 'nearby' && <b className="reg-badge local">📍 {t('Near')} {userCity}</b>}
                  {reg === 'away' && <b className="reg-badge away">🌐 {t('Out of region')}</b>}
                  {unlocked && <b className="unlock">🔓 {t('Price unlocked')}</b>}
                  {failed && <b className="unlock bad">⌛ {t('Did not fill')}</b>}
                </div>
                <div className="club-body">
                  <h3>{L(c.title)}</h3>
                  <p className="mono">📍 {c.area} · {t('hosted by')} {c.host}</p>
                  <p className="club-farmer">
                    🧑‍🌾 {farmer ? farmer.name : t('Partner farm')} · <b>{qty} {p.unit}</b> / {t('member')}
                    {moq ? ` · ${t('Farm MOQ')}: ${moq} ${p.unit}` : ''}
                  </p>
                  {reg === 'away' && (
                    <p className="away-note">🌐 {t('Outside')} {userCity} — {t('only join if you can collect in')} {c.area}</p>
                  )}
                  <div className="price-pair">
                    <b>{inr(c.price)}</b>
                    {retailCompare > c.price && <s>{inr(retailCompare)}</s>}
                    {savePct > 0 && <span className="chip ok">{t('Save')} {savePct}%</span>}
                    <small>/ {qty > 1 ? `${qty} ${p.unit}` : p.unit}</small>
                  </div>
                  <div className="prog"><i style={{ width: pct + '%' }} /></div>
                  <div className="club-meta"><span><b>{c.members}</b>/{c.target} {t('members')} ({c.target * qty} {p.unit} {t('goal')})</span><span>{full ? t('Goal reached 🎉') : t('{n} more to unlock', { n: c.target - c.members })}</span></div>
                  <p className="club-deadline">⏳ {ended ? `${t('Closed')} ${fmtDateTime(c.closesAt)}` : `${t('Closes')} ${fmtDateTime(c.closesAt)} · ${fmtLeft(left)} ${t('left')}`}</p>
                  {m && <p className={`club-status ${m.status}`}>
                    {m.status === 'active' && <>✔ {t('You joined')} · {t('paid')} {inr(m.amount)}</>}
                    {m.status === 'confirmed' && <>✔ {t('Prepaid')} {inr(m.amount)} · {t('order confirmed at club price')}</>}
                    {m.status === 'credited' && <>🏦 {inr(m.amount)} {t('credited to your Vault')}</>}
                    {m.status === 'refunded' && <>↩ {inr(m.amount)} {t('refunded')}</>}
                  </p>}
                  <div className="club-actions">
                    {live && m.status === 'confirmed' && <button className="btn btn-sun" onClick={() => buy(c)} data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">{t('Buy more at club price')}</span></button>}
                    {live && m.status === 'active' && <button className="btn btn-ghost" onClick={() => setRefundFor(m)} data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">↩ {t('Request refund')}</span></button>}
                    {m?.status === 'credited' && <button className="btn btn-ghost" onClick={() => setRefundFor(m)} data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">↩ {t('Refund to bank / method')}</span></button>}
                    {!live && m?.status !== 'credited' && (ended || full
                      ? <button className="btn btn-ghost" disabled><span className="btn-fill" /><span className="btn-txt">{failed ? t('Closed — did not fill') : ended ? t('Closed') : t('Club full')}</span></button>
                      : <button className="btn btn-dark" onClick={() => startJoin(c)} data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">{t('Join Food Club')} · {inr(c.price)}</span></button>)}
                    {canDelete && <button type="button" className="btn-sm danger" onClick={() => setDeleteFor(c)}>🗑 {t('Delete')}</button>}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {refundFor && <RefundModal key="refund" m={refundFor} club={clubs.find((c) => c.id === refundFor.clubId)} onClose={() => setRefundFor(null)} onRefund={refundMembership} />}

        {deleteFor && (
          <motion.div key="del" className="pay-scrim" data-lenis-prevent initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !delBusy && setDeleteFor(null)}>
            <motion.div className="modal" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} onClick={(e) => e.stopPropagation()}>
              <h3 className="h3">🗑 {t('Delete Food Club?')}</h3>
              <p><b>{L(deleteFor.title)}</b> ({deleteFor.area})</p>
              <p className="muted small">
                {mine(deleteFor.id)?.status === 'active'
                  ? t('Your host payment will be refunded automatically to your original payment method and the club will be removed.')
                  : t('This removes the club from Food Clubs. Clubs with other active paid members cannot be deleted.')}
              </p>
              <div className="row-btns">
                <button type="button" className="btn btn-dark" disabled={delBusy} onClick={confirmDelete}><span className="btn-fill" /><span className="btn-txt">{delBusy ? t('Deleting…') : t('Confirm delete')}</span></button>
                <button type="button" className="link" disabled={delBusy} onClick={() => setDeleteFor(null)}>{t('Cancel')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {awayWarn && (
          <motion.div key="away" className="pay-scrim" data-lenis-prevent initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setAwayWarn(null)}>
            <motion.div className="modal" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} onClick={(e) => e.stopPropagation()}>
              <h3 className="h3">🌐 {t('Out-of-region Food Club')}</h3>
              <p><b>{L(awayWarn.title)}</b> {t('is hosted in')} <b>{awayWarn.area}</b>, {t('which is outside your city')} (<b>{userCity}</b>).</p>
              <p className="muted small">{t('Neighbourhood Food Clubs pool bulk deliveries for local pickup/delivery in that locality. Only join if you are in or collecting from that area.')}</p>
              <div className="row-btns">
                <button className="btn btn-dark" onClick={() => { const c = awayWarn; setAwayWarn(null); performJoin(c); }}><span className="btn-fill" /><span className="btn-txt">{t('Join anyway')} · {inr(awayWarn.price)}</span></button>
                <button className="link" onClick={() => setAwayWarn(null)}>{t('Cancel')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {open && selectedItem && (
          <motion.div key="create" className="pay-scrim" data-lenis-prevent initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.div className="modal" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} onClick={(e) => e.stopPropagation()}>
              <h3 className="h3">{t('Start a Farmer Bulk Club')}</h3>
              <label>{t('Farmer produce (active MOQ listings)')}
                <select value={selectedItem.p.id} onChange={(e) => {
                  const nextItem = farmerItems.find((x) => x.p.id === e.target.value);
                  if (nextItem) applyItemDefaults(nextItem, qtyVal || 1, f.area, f.closesAt);
                }}>
                  {farmerItems.map((item) => (
                    <option key={item.p.id} value={item.p.id}>
                      {item.p.emoji} {lang === 'hi' ? item.p.hi : item.p.en} — {item.farmerName} ({item.farmerLoc}) · {inr(item.bulkPrice)}/{item.p.unit} · MOQ {item.moq} {item.p.unit}
                    </option>
                  ))}
                </select>
              </label>

              <div className="moq-box">
                <div><b>🧑‍🌾 {selectedItem.farmerName}</b> <small className="muted">({selectedItem.farmerLoc})</small></div>
                <div className="moq-grid">
                  <span>{t('Farmer rate')}: <b>{inr(selectedItem.bulkPrice)}/{selectedItem.p.unit}</b>{selectedItem.p.price > selectedItem.bulkPrice && <small className="muted"> (<s>{inr(selectedItem.p.price)}</s>)</small>}</span>
                  <span>{t('Farmer MOQ')}: <b>{selectedItem.moq} {selectedItem.p.unit}</b></span>
                  <span>{t('Available')}: <b>{selectedItem.availStock} {selectedItem.p.unit}</b></span>
                </div>
              </div>

              <label>{t('Your neighbourhood / locality')}<input value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} placeholder="Model Town, Jalandhar" /></label>
              <LocationPicker label={t('Pick locality on map')} onSelect={(loc) => setF((x) => ({ ...x, area: `${loc.locality || loc.city}, ${loc.state}` }))} />

              <div className="row3">
                <label>{t('Qty / member')} ({selectedItem.p.unit})
                  <input type="number" min="1" max="50" step="1" value={f.qtyPerMember} onChange={(e) => {
                    const raw = e.target.value;
                    const q = parseInt(raw, 10);
                    if (q > 0) {
                      const minT = Math.max(2, Math.ceil(selectedItem.moq / q));
                      setF((x) => ({ ...x, qtyPerMember: raw, target: String(minT) }));
                    } else {
                      setF((x) => ({ ...x, qtyPerMember: raw }));
                    }
                  }} />
                </label>
                <label>{t('Members needed')}
                  <input type="number" min="2" max="500" step="1" value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })} />
                </label>
                <label>{t('Farmer rate')} (/{selectedItem.p.unit})
                  <input type="text" readOnly value={inr(selectedItem.bulkPrice)} style={{ opacity: 0.85, cursor: 'default' }} />
                </label>
              </div>

              <label>{t('Closing date & time')}
                <input type="datetime-local" min={toLocalInput(now + 60 * 60 * 1000)} max={toLocalInput(now + 30 * 86400 * 1000)} value={f.closesAt} onChange={(e) => setF({ ...f, closesAt: e.target.value })} />
                {closeValid && <small className="muted">{t('Closes')} {fmtDateTime(closeMs)} ({fmtLeft(closeMs - now)} {t('from now')})</small>}
                {!closeValid && <small style={{ color: 'var(--chili)' }}>{t('Pick a closing time between 30 minutes and 30 days from now')}</small>}
              </label>

              <div className={`pool-summary ${moqMet && withinStock && qtyVal > 0 && targetVal >= 2 ? 'ok' : 'warn'}`}>
                <div>
                  <span>{t('Total pooled order')}: <b>{pooledQty} {selectedItem.p.unit}</b> ({inr(totalPoolValue)})</span>
                  <small>
                    {!(qtyVal >= 1 && targetVal >= 2)
                      ? `⚠ ${t('Enter valid quantity (≥1) and members (≥2)')}`
                      : !withinStock
                        ? `⚠ ${t('Exceeds farmer stock')} (${selectedItem.availStock} ${selectedItem.p.unit})`
                        : !moqMet
                          ? `⚠ ${t('Needs')} ${selectedItem.moq - pooledQty} ${selectedItem.p.unit} ${t('more to reach MOQ')} (${selectedItem.moq} ${selectedItem.p.unit})`
                          : `✔ ${t('Meets farmer MOQ')} (${selectedItem.moq} ${selectedItem.p.unit})`}
                  </small>
                </div>
                <div>
                  <span>{t('Each member pays')}: <b>{inr(memberSharePrice)}</b> <small className="muted">({Math.max(1, qtyVal)} {selectedItem.p.unit} × {inr(selectedItem.bulkPrice)})</small></span>
                </div>
              </div>

              <p className="muted small">{t('As host you pay your share first to open the pool. If the goal isn’t met by the deadline, everyone is credited to their Vault.')}</p>
              <div className="row-btns">
                <button className="btn btn-dark" disabled={!canCreate} style={!canCreate ? { opacity: 0.5, cursor: 'not-allowed' } : undefined} onClick={create}><span className="btn-fill" /><span className="btn-txt">{t('Create club')} · {inr(memberSharePrice)}</span></button>
                <button className="link" onClick={() => setOpen(false)}>{t('Cancel')}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
