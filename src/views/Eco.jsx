'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import EcoGlobe from '../components/EcoGlobe';
import { EcoCounter, ECO_HEADLINE_STATS, ECO_MONTHLY_KG, Words, useReveals, BarChart, Btn, useBuyer } from '../components/ui';
import { useI18n } from '../i18n';
import { useStore } from '../store';

const PACK = [
  { e: '🧶', en: 'Jute bags', hi: 'जूट के थैले', d: { en: 'Woven by women self-help groups in West Bengal. Reusable for years.', hi: 'पश्चिम बंगाल के महिला स्वयं सहायता समूहों द्वारा बुने। वर्षों तक दोबारा उपयोग।' } },
  { e: '🍃', en: 'Banana-leaf wraps', hi: 'केले के पत्तों की पैकिंग', d: { en: 'Fresh leaves from Kerala and Tamil Nadu farms; fully compostable.', hi: 'केरल और तमिलनाडु के खेतों के ताज़े पत्ते; पूरी तरह कम्पोस्ट योग्य।' } },
  { e: '🫙', en: 'Returnable glass jars', hi: 'लौटाने योग्य काँच के जार', d: { en: 'Honey, ghee and pickles — return the jar on your next delivery.', hi: 'शहद, घी और अचार — अगली डिलीवरी पर जार लौटाएँ।' } },
  { e: '📦', en: 'Paper-pulp trays', hi: 'पेपर-पल्प ट्रे', d: { en: 'Moulded from recycled paper to cushion eggs and fruit.', hi: 'अंडों और फलों को सुरक्षित रखने के लिए रीसायकल्ड काग़ज़ से बनी।' } },
  { e: '🌽', en: 'Cornstarch films', hi: 'कॉर्नस्टार्च फ़िल्म', d: { en: 'Home-compostable film for leafy greens.', hi: 'पत्तेदार सब्ज़ियों के लिए घर पर कम्पोस्ट होने वाली फ़िल्म।' } },
  { e: '🎋', en: 'Sugarcane bagasse boxes', hi: 'गन्ने की खोई के डिब्बे', d: { en: 'Made from the fibre left after pressing cane in Punjab and UP.', hi: 'पंजाब और यूपी में गन्ना पेरने के बाद बचे रेशे से बने।' } },
];

const useIsoLayout = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export default function Eco() {
  const { t, lang } = useI18n(); const buyer = useBuyer(); const root = useRef(); const [orders, setOrders] = useState(8);
  useReveals(root, [lang]);
  useIsoLayout(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray('[data-count]').forEach((el) => { const to = parseFloat(el.dataset.count); const o = { v: 0 }; gsap.to(o, { v: to, duration: 2.2, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true }, onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString('en-IN')) }); });
    }, root); return () => ctx.revert();
  }, []);
  const saved = useStore((s) => (s.user?.role === 'customer' ? s.ecoSaved : 0)); const perOrder = 0.06; const yr = orders * 12 * perOrder;
  return (
    <div ref={root}>
      <section className="eco dark page eco-hero"><div className="wrap eco-grid">
        <div><p className="eyebrow light">{t('Sustainable packaging')}</p><Words as="h1" className="h1 light" text={t('Packaging that returns to the earth.')} /><p className="lead light" data-reveal>{t('We replaced plastic with jute, leaves, glass and compostable fibre — and we count every gram.')}</p><EcoCounter big /></div>
        <EcoGlobe />
      </div></section>
      <section className="wrap sec"><div className="stat-row">
        {[...ECO_HEADLINE_STATS, [92, '% compostable packs']].map(([n, l]) => <div key={l} className="stat" data-reveal><b data-count={n}>0</b><span>{t(l)}</span></div>)}
      </div></section>
      <section className="wrap sec"><div className="sec-head"><div><p className="eyebrow" data-reveal>{t('The alternatives')}</p><Words className="h2" text={t('Six swaps replacing plastic')} /></div></div>
        <div className="grid3">{PACK.map((p) => <article className="pack" key={p.en} data-reveal><span>{p.e}</span><h4>{lang === 'hi' ? p.hi : p.en}</h4><p className="muted">{p.d[lang]}</p></article>)}</div></section>
      <section className="wrap sec calc" data-reveal>
        <div><p className="eyebrow">{t('Impact calculator')}</p><h2 className="h2">{t('How much plastic could you avoid?')}</h2>
          <label className="range">{t('Orders per month')}: <b>{orders}</b><input type="range" min="1" max="30" value={orders} onChange={(e) => setOrders(+e.target.value)} /></label>
          <p className="lead">{t('You would avoid about')} <b className="big-n">{yr.toFixed(1)} kg</b> {t('of plastic every year — roughly')} <b>{Math.round(yr * 50)}</b> {t('single-use bags.')}</p>{saved > 0 && <p className="lead">🌍 {t('Your orders so far have already saved')} <b>{saved.toFixed(2)} kg</b> {t('of plastic.')}</p>}</div>
        <div><p className="eyebrow">{t('Plastic avoided per month (kg)')}</p><BarChart data={ECO_MONTHLY_KG.data} labels={ECO_MONTHLY_KG.labels} /></div>
      </section>
      {buyer && <section className="wrap sec center"><Btn to="/shop" variant="dark">{t('Shop plastic-free')} →</Btn></section>}
    </div>
  );
}
