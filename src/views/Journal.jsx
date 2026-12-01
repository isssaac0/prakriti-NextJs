'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { motion, useScroll, useSpring } from 'framer-motion';
import { Words, useReveals, Btn, useBuyer } from '../components/ui';
import { useI18n } from '../i18n';
import { ARTICLES } from '../data/content';

export function Journal() {
  const { t, lang } = useI18n(); const root = useRef(); const [cat, setCat] = useState('all'); useReveals(root, [lang]);
  const cats = [...new Set(ARTICLES.map((a) => a.cat.en))];
  const list = ARTICLES.filter((a) => cat === 'all' || a.cat.en === cat); const [first, ...rest] = list;
  return (
    <div ref={root} className="page wrap">
      <header className="page-head"><p className="eyebrow">{t('The Prakriti Journal')}</p><Words as="h1" className="h1" text={t('Stories from the soil')} /><p className="lead" data-reveal>{t('Essays on organic food, sustainable farming and healthy eating — written to help you shop with confidence.')}</p></header>
      <div className="pills" data-reveal><button className={cat === 'all' ? 'on' : ''} onClick={() => setCat('all')}>{t('All')}</button>{cats.map((c) => <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{t(c)}</button>)}</div>
      {first && <Link href={`/journal/${first.id}`} className="feature-article" data-reveal data-cursor="hover"><div className="fa-art" style={{ background: `linear-gradient(135deg, ${first.g[0]}, ${first.g[1]})` }}><span>{first.emoji}</span></div><div><small className="mono">{first.cat[lang]} · {first.min} {t('min read')}</small><h2 className="h2">{first.title[lang]}</h2><p className="lead">{first.excerpt[lang]}</p><span className="link">{t('Read article')} →</span></div></Link>}
      <div className="grid3">{rest.map((a) => (
        <Link href={`/journal/${a.id}`} className="acard" key={a.id} data-reveal data-cursor="hover"><div className="acard-art" style={{ background: `linear-gradient(135deg, ${a.g[0]}, ${a.g[1]})` }}><span>{a.emoji}</span></div><small className="mono">{a.cat[lang]} · {a.min} {t('min read')}</small><h4>{a.title[lang]}</h4><p className="muted">{a.excerpt[lang]}</p></Link>))}</div>
    </div>
  );
}

export function Article() {
  const { id } = useParams(); const { t, lang } = useI18n(); const buyer = useBuyer(); const a = ARTICLES.find((x) => x.id === id);
  const { scrollYProgress } = useScroll(); const sx = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  useEffect(() => { window.scrollTo(0, 0); }, [id]);
  if (!a) return <div className="page wrap"><p>Article not found.</p></div>;
  const more = ARTICLES.filter((x) => x.id !== id).slice(0, 2);
  return (
    <article className="page article">
      <motion.div className="read-progress" style={{ scaleX: sx }} />
      <header className="art-hero" style={{ background: `linear-gradient(135deg, ${a.g[0]}, ${a.g[1]})` }}><span className="art-emoji">{a.emoji}</span><div className="wrap narrow"><small className="mono">{a.cat[lang]} · {a.min} {t('min read')}</small><Words as="h1" className="h1" text={a.title[lang]} /></div></header>
      <div className="wrap narrow prose">
        <p className="lead">{a.excerpt[lang]}</p>
        {lang === 'hi' && <aside className="hi-summary"><b>सारांश</b>{a.body.hi.map((p, i) => <p key={i}>{p}</p>)}<small className="muted">{t('The full article below is in English.')}</small></aside>}
        {a.sections.length > 1 && <nav className="toc" aria-label={t('In this article')}><b>{t('In this article')}</b><ol>{a.sections.map((x, i) => <li key={i}><a href={`#sec-${i}`} onClick={(e) => { e.preventDefault(); document.getElementById(`sec-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>{x.h}</a></li>)}</ol></nav>}
        {a.sections.map((sec, si) => (
          <section key={si} id={`sec-${si}`} className="art-sec">
            <h2 className="art-h2"><em>{String(si + 1).padStart(2, '0')}</em>{sec.h}</h2>
            {sec.p.map((p, i) => <p key={i} className={si === 0 && i === 0 ? 'dropcap' : ''}>{p}</p>)}
          </section>
        ))}
        <div className="byline"><span className="seller-avatar sm">P</span><div><b>{t('The Prakriti Editorial Team')}</b><small className="muted">{t('Reviewed with partner farmers')}</small></div></div>
      </div>
      <div className="wrap"><h3 className="h3">{t('Keep reading')}</h3><div className="grid2">{more.map((m) => <Link href={`/journal/${m.id}`} className="acard" key={m.id} data-cursor="hover"><div className="acard-art" style={{ background: `linear-gradient(135deg, ${m.g[0]}, ${m.g[1]})` }}><span>{m.emoji}</span></div><h4>{m.title[lang]}</h4></Link>)}</div>{buyer && <Btn to="/shop" variant="dark">{t('Shop the harvest')} →</Btn>}</div>
    </article>
  );
}
