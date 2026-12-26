'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { PORTFOLIO_CATEGORIES, SECTORS, lab } from '@/config/taxonomy';
import VideoBlock from './VideoBlock';

function Modal({ p, lang, t, onClose }) {
  const [i, setI] = useState(0); const en = lang === 'en'; const n = p.images.length;
  const title = en ? p.title_en || p.title_ar : p.title_ar || p.title_en;
  const desc = en ? p.desc_en || p.desc_ar : p.desc_ar || p.desc_en; const scope = en ? p.scope_en || p.scope_ar : p.scope_ar || p.scope_en;
  useEffect(() => {
    const rtl = document.documentElement.dir === 'rtl';
    const h = (e) => { if (e.key === 'Escape') onClose(); if (n > 1 && e.key === 'ArrowRight') setI((x) => (x + (rtl ? -1 : 1) + n) % n); if (n > 1 && e.key === 'ArrowLeft') setI((x) => (x + (rtl ? 1 : -1) + n) % n); };
    window.addEventListener('keydown', h); document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', h); document.body.style.overflow = ''; };
  }, [n, onClose]);
  const im = p.images[i]; const alt = (en ? im.alt_en || im.alt_ar : im.alt_ar || im.alt_en) || title;
  return (
    <div className="pmodal" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="pbox" onClick={(e) => e.stopPropagation()}>
        <button className="wclose" onClick={onClose} aria-label={t.close}>×</button>
        <div className="pview">
          <img src={im.src} alt={alt} />
          {im.kind !== 'normal' && <span className="pkind">{im.kind === 'before' ? t.pg.before : t.pg.after}</span>}
          {n > 1 && <><button className="pnav p" onClick={() => setI((i - 1 + n) % n)} aria-label={t.prev}>{lang === 'ar' ? '›' : '‹'}</button><button className="pnav n" onClick={() => setI((i + 1) % n)} aria-label={t.next}>{lang === 'ar' ? '‹' : '›'}</button></>}
        </div>
        {n > 1 && <div className="pthumbs">{p.images.map((x, k) => <button key={x.id} className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={`${k + 1}`}><img src={x.thumb} alt="" loading="lazy" />{x.kind !== 'normal' && <span>{x.kind === 'before' ? t.pg.before : t.pg.after}</span>}</button>)}</div>}
        <div className="pinfo">
          <h3>{title}</h3>
          <p className="pmeta">{[lab(PORTFOLIO_CATEGORIES, p.category, lang), lab(SECTORS, p.sector, lang), p.city].filter(Boolean).join(' · ')}</p>
          {desc && <p>{desc}</p>}{scope && <p><b>{t.pg.scope}:</b> {scope}</p>}
          {p.video && <VideoBlock video={p.video} title={title} t={t} />}
          <Link className="btn" href="/request#company" onClick={onClose}>{t.requestProjectQuote}</Link>
        </div>
      </div>
    </div>
  );
}

export default function PortfolioView({ projects, lang, t }) {
  const en = lang === 'en';
  const [cat, setCat] = useState('all'); const [sec, setSec] = useState('all'); const [open, setOpen] = useState(null);
  const real = projects.length > 0;
  const cats = useMemo(() => PORTFOLIO_CATEGORIES.filter(([k]) => projects.some((p) => p.category === k)), [projects]);
  const shown = projects.filter((p) => (cat === 'all' || p.category === cat) && (sec === 'all' || p.sector === sec));
  return (
    <>
      {!real && <p className="notice">{t.notice}</p>}
      <div className="filters">
        <div className="chips" role="tablist" aria-label={t.pg.allCats}>
          <button className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>{t.pg.allCats}</button>
          {(real ? cats : PORTFOLIO_CATEGORIES).map(([k, ar, e2]) => <button key={k} className={`chip ${cat === k ? 'on' : ''}`} onClick={() => setCat(k)}>{en ? e2 : ar}</button>)}
        </div>
        <div className="chips sec" role="tablist" aria-label={t.pg.allSectors}>
          <button className={`chip ${sec === 'all' ? 'on' : ''}`} onClick={() => setSec('all')}>{t.pg.allSectors}</button>
          {SECTORS.map(([k, ar, e2]) => <button key={k} className={`chip ${sec === k ? 'on' : ''}`} onClick={() => setSec(k)}>{en ? e2 : ar}</button>)}
        </div>
      </div>
      {!real ? <div className="grid">{Array.from({ length: 8 }, (_, i) => <div key={i} className="tile fake ph"><span className="badge">{t.illustrative}</span></div>)}</div>
        : shown.length === 0 ? <div className="empty">{t.pg.noWorks}</div>
        : <div className="pgrid">{shown.map((p) => { const title = en ? p.title_en || p.title_ar : p.title_ar || p.title_en; return (
            <article key={p.id} className="pcard">
              <button className="pimg" onClick={() => setOpen(p)} aria-label={`${t.pg.openWork}: ${title}`}>
                <img src={p.images[0].thumb} alt={(en ? p.images[0].alt_en || p.images[0].alt_ar : p.images[0].alt_ar) || title} loading="lazy" />
                <span className="pbadges">{p.video && <i>▶ {t.pg.video}</i>}{p.images.length > 1 && <i>{p.images.length} {t.pg.imagesCount}</i>}</span>
              </button>
              <div className="pbody"><h3>{title}</h3>
                <p className="pmeta">{[lab(PORTFOLIO_CATEGORIES, p.category, lang), lab(SECTORS, p.sector, lang), p.city].filter(Boolean).join(' · ')}</p></div>
            </article>); })}</div>}
      {open && <Modal p={open} lang={lang} t={t} onClose={() => setOpen(null)} />}
    </>
  );
}
