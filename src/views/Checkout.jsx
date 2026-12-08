'use client';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from '../router';
import { useStore, calcTotals, inr } from '../store';
import { useI18n } from '../i18n';
import { Words, Confetti, useReveals, RatingBadge } from '../components/ui';
import LocationPicker from '../components/LocationPicker';
import { CITIES, STATES } from '../data/catalog';

export default function Checkout() {
  const { t, lang } = useI18n(); const nav = useNavigate(); const root = useRef();
  const s = useStore(); const coupon = s.coupons.find((c) => c.code === s.couponCode); const totals = calcTotals(s.cart, coupon);
  const [addr, setAddr] = useState({ name: s.user?.name || '', phone: '', line: '', city: s.user?.city || 'Jalandhar', state: 'Punjab', pin: '' });
  const [errs, setErrs] = useState({}); const [busy, setBusy] = useState(false); const [method, setMethod] = useState(s.config.razorpay ? 'ONLINE' : 'COD'); const [done, setDone] = useState(null); const [msg, setMsg] = useState(null); const [code, setCode] = useState('');
  const codeInputRef = useRef();
  useReveals(root, [lang]);
  useEffect(() => { if (!s.user && !done) nav('/auth?next=/checkout'); else if (s.user?.role === 'customer') s.refreshCoupons(); }, [s.user?.id]); // eslint-disable-line
  const validate = () => {
    const e = {}; if (addr.name.trim().length < 2) e.name = 'Enter your full name'; if (!/^[6-9]\d{9}$/.test(addr.phone)) e.phone = 'Enter a valid 10-digit Indian mobile number';
    if (addr.line.trim().length < 6) e.line = 'Enter your house / street address'; if (addr.city.trim().length < 2) e.city = 'Enter your city, town or village';
    if (!STATES.includes(addr.state)) e.state = 'Select an Indian state or union territory';
    if (!/^[1-9]\d{5}$/.test(addr.pin)) e.pin = 'Enter a valid 6-digit Indian PIN code'; setErrs(e); return !Object.keys(e).length;
  };
  const onCity = (c) => { const st = CITIES.find((x) => x[0].toLowerCase() === c.trim().toLowerCase())?.[1]; setAddr({ ...addr, city: c, state: st || addr.state }); };
  const start = async () => {
    if (busy) return; if (!validate()) { s.notify(t('Please fix the highlighted fields'), 'err'); return; } const bad = s.validateCart(); if (bad) { s.notify(bad, 'err'); return; }
    setBusy(true); const res = await s.placeOrder({ method, address: addr }); setBusy(false);
    if (res.error) { s.notify(res.error, 'err'); return; } setDone(res);
  };
  const availableCoupons = s.coupons.filter((c) => c.active && (c.usageLimit == null || c.uses < c.usageLimit) && (!c.personal || s.myCoupons.includes(c.code)));
  const apply = async () => { const r = await s.applyCoupon(code); setMsg(r); if (r.ok) setCode(''); };
  const toGo = Math.max(0, 1000 - totals.total);

  if (done) return (
    <div className="page wrap done" ref={root}>
      <Confetti run />
      <div className="done-card"><span className="done-emoji">🎉</span><Words as="h1" className="h1" text={t('Order placed!')} />
        <p className="lead">{t('Order')} <b>{done.order.id}</b> · {inr(done.order.total)} · {t('You will earn')} <b>{done.earned}</b> {t('green points')}{done.order.payment.method === 'COD' && <> · {t('Pay on delivery')}</>}</p>
        {done.eligible && <div className="reward-note">🎡 {t('You unlocked a spin on the Reward Wheel!')} <Link to="/rewards" className="link">{t('Spin now')} →</Link></div>}
        <div className="row-btns"><Link to="/dashboard" className="btn btn-dark" data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">{t('Track my order')} →</span></Link><Link to="/shop" className="btn btn-ghost" data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">{t('Keep shopping')}</span></Link></div>
      </div>
    </div>
  );
  if (!s.cart.length) return <div className="page wrap" ref={root}><div className="empty big"><span>🧺</span><h2 className="h2">{t('Your basket is empty')}</h2><Link to="/shop" className="link">{t('Start shopping')} →</Link></div></div>;
  const field = (k, label, props = {}) => <label className={errs[k] ? 'err' : ''}>{t(label)}<input value={addr[k]} onChange={(e) => setAddr({ ...addr, [k]: e.target.value })} {...props} />{errs[k] && <em>{t(errs[k])}</em>}</label>;
  return (
    <div ref={root} className="page wrap">
      <header className="page-head"><p className="eyebrow">{t('Almost there')}</p><Words as="h1" className="h1" text={t('Checkout')} /></header>
      <div className="co-grid">
        <section className="co-form" data-reveal>
          <h3 className="h3">{t('Delivery address')}</h3>
          <LocationPicker label={t('Pick delivery location on map')} onSelect={(loc) => setAddr((a) => ({ ...a, line: loc.line || a.line, city: loc.city || a.city, state: loc.state || a.state, pin: loc.pin || a.pin }))} />
          <div className="form-grid">
            {field('name', 'Full name', { autoComplete: 'name' })}{field('phone', 'Mobile number', { inputMode: 'numeric', maxLength: 10, placeholder: '98765 43210' })}
            <div className="span2">{field('line', 'House no., street, area', { placeholder: 'e.g. 14, Model Town' })}</div>
            <label className={errs.city ? 'err' : ''}>{t('City / Town / Village')}<input list="in-cities" value={addr.city} onChange={(e) => onCity(e.target.value)} placeholder="e.g. Jalandhar, Indore, Siliguri" />{errs.city && <em>{t(errs.city)}</em>}</label>
            <datalist id="in-cities">{CITIES.map(([c]) => <option key={c} value={c} />)}</datalist>
            <label className={errs.state ? 'err' : ''}>{t('State / UT')}<select value={addr.state} onChange={(e) => setAddr({ ...addr, state: e.target.value })}>{STATES.map((c) => <option key={c}>{c}</option>)}</select>{errs.state && <em>{t(errs.state)}</em>}</label>
            {field('pin', 'PIN code', { inputMode: 'numeric', maxLength: 6, placeholder: '144001' })}
          </div>
          <h3 className="h3">{t('Coupons')}</h3>
          <div className="coupon-row">
            <input ref={codeInputRef} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); apply(); } }} placeholder={t('Enter coupon code')} />
            <button type="button" className="btn-sm" onClick={apply}>{t('Apply')}</button>
          </div>
          {msg && <p className={`hint ${msg.ok ? 'ok' : 'bad'}`}>{msg.ok ? '✔ ' : ''}{t(msg.msg)}</p>}
          {s.couponCode && (
            <div className="applied-coupon">
              <div>
                <b>🎟 {s.couponCode}</b>
                <small>{totals.error ? t(totals.error) : coupon?.type === 'ship' ? t('Free delivery applied') : totals.discount > 0 ? `${t('You save')} ${inr(totals.discount)}` : t('Applied')}</small>
              </div>
              <button type="button" className="btn-sm danger" onClick={() => { s.removeCoupon(); setMsg(null); }}>{t('Remove')}</button>
            </div>
          )}
          {availableCoupons.length > 0 && (
            <>
              <p className="muted small" style={{ marginTop: 12 }}>{t('Tap a coupon below to fill the box, then click Apply (1 coupon per order).')}</p>
              <div className="coupon-chips">
                {availableCoupons.map((c) => {
                  const isApplied = s.couponCode === c.code;
                  const isPicked = code.trim().toUpperCase() === c.code;
                  const left = c.usageLimit != null ? Math.max(0, c.usageLimit - c.uses) : null;
                  return (
                    <button
                      type="button"
                      key={c.code}
                      className={`cchip ${isApplied ? 'on' : isPicked ? 'picked' : ''}`}
                      onClick={() => { setCode(c.code); setMsg(null); codeInputRef.current?.focus(); }}
                    >
                      <span className="cchip-top">
                        <b>{c.code}</b>
                        {isApplied && <em className="chip ok">{t('Applied')}</em>}
                        {!isApplied && c.personal && <em className="chip warn">{t('Reward')}</em>}
                        {!isApplied && left !== null && left <= 20 && <em className="chip">{left} {t('left')}</em>}
                      </span>
                      <small>{c.label[lang]}</small>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </section>
        <aside className="co-sum" data-reveal>
          <h3 className="h3">{t('Order summary')}</h3>
          {s.cart.map((l) => { const p = s.products.find((x) => x.id === l.pid); return <div className="sum-line col" key={l.key}><div className="sl-top"><span>{p.emoji} {lang === 'hi' ? p.hi : p.en} × {l.qty}</span><b>{inr(l.price * l.qty)}</b></div><div className="sl-sub">{l.mode === 'farmer' ? <span className="mode-tag farm">🧑‍🌾 {t('Farmer-direct')} · MOQ {l.moq} {p.unit}</span> : <span className="mode-tag">🏪 {t('Retailer')}</span>}<RatingBadge id={l.mode === 'farmer' ? l.fid : p.seller} /></div></div>; })}
          {s.cart.some((l) => l.mode === 'farmer') && <p className="hint ok">🚜 {t('Farmer-direct items ship separately from the farm in 3–7 days.')}</p>}
          <hr />
          <div className="sum"><span>{t('Subtotal')}</span><b>{inr(totals.subtotal)}</b></div>
          {totals.discount > 0 && <div className="sum good"><span>{t('Coupon')} ({s.couponCode})</span><b>−{inr(totals.discount)}</b></div>}
          <div className="sum"><span>{t('Delivery')}</span><b>{totals.shipping ? inr(totals.shipping) : t('Free')}</b></div>
          <div className="sum total"><span>{t('Total')}</span><b>{inr(totals.total)}</b></div>
          <div className="reward-meter"><div className="prog"><i style={{ width: Math.min(100, (totals.total / 1000) * 100) + '%' }} /></div><small>{toGo > 0 ? `🎡 ${t('Add ₹{n} more to unlock a Reward Wheel spin', { n: toGo })}` : `🎡 ${t('Spin unlocked with this order!')}`}</small></div>
          <div className="seg" style={{ marginBottom: 10 }}><button type="button" className={method === 'ONLINE' ? 'on' : ''} disabled={!s.config.razorpay} onClick={() => setMethod('ONLINE')}>{t('Pay online')}</button><button type="button" className={method === 'COD' ? 'on' : ''} onClick={() => setMethod('COD')}>{t('Cash on delivery')}</button></div>
          <button className="btn btn-sun wide" onClick={start} disabled={busy} data-cursor="hover"><span className="btn-fill" /><span className="btn-txt">{busy ? t('Processing…') : method === 'ONLINE' ? t('Pay securely') : t('Place order')} · {inr(totals.total)}</span></button>
          <small className="muted">{method === 'ONLINE' ? t('Secure payment by Razorpay — UPI, cards, netbanking and wallets.') : t('Pay the delivery partner when your order arrives.')}</small>
        </aside>
      </div>
    </div>
  );
}
