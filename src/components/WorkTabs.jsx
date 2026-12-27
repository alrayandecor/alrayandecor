'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

const TABS = [
  ['مطابخ', 'Kitchens', ['kitchens-dining']], ['غرف نوم ودريسنج', 'Bedrooms & dressing', ['dressing-bedrooms']],
  ['أبواب', 'Doors', ['wooden-doors']], ['أثاث منزلي', 'Home furniture', ['home-furniture']],
  ['ديكورات ومكتبات الشاشة', 'Decor & TV units', ['tv-units', 'decor-wall-cladding']],
  ['أرضيات', 'Flooring', ['parquet-flooring-railings']], ['تصميم 3D', '3D design', ['interior-3d-design']]
];

export default function WorkTabs({ lang, services, projects }) {
  const [tab, setTab] = useState(0); const [item, setItem] = useState(null);
  const en = lang === 'en'; const tr = (o, k) => o?.[`${k}_${en ? 'en' : 'ar'}`] || o?.[`${k}_ar`] || '';
  const slugs = TABS[tab][2];
  const mine = services.filter((s) => slugs.includes(s.slug));
  const works = projects.filter((p) => mine.some((s) => s.id && s.id === p.service_id)).slice(0, 4);
  const cover = works[0]?.images[0]?.src || mine[0]?.image;
  useEffect(() => { const h = (e) => e.key === 'Escape' && setItem(null); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, []);
  const quote = () => {
    window.dispatchEvent(new CustomEvent('rayan-service', { detail: slugs[0] }));
    setItem(null); document.getElementById('quote')?.scrollIntoView({ behavior: 'smooth' });
  };
  return (
    <section id="works" className="section">
      <div className="wrap">
        <div className="tabs2" role="tablist">
          {TABS.map((t, i) => <button key={t[1]} type="button" role="tab" aria-selected={i === tab} onClick={() => setTab(i)}>{t[en ? 1 : 0]}</button>)}
        </div>
        <div role="tabpanel">
          {cover && <img className="tcover" src={cover} alt={TABS[tab][en ? 1 : 0]} />}
          <p>{tr(mine[0], 'short')}</p>
          <div className="works2">
            {works.map((p) => <button key={p.id} type="button" onClick={() => setItem(p)}><img src={p.images[0].thumb} alt={tr(p, 'title')} loading="lazy" /><span>{tr(p, 'title')}</span></button>)}
          </div>
          <Link className="btn sm" href={`/services/${slugs[0]}`}>{en ? 'Show more' : 'عرض المزيد'}</Link>
        </div>
      </div>
      {item && (
        <div className="modal2" role="dialog" aria-modal="true" aria-label={tr(item, 'title')} onClick={() => setItem(null)}>
          <div onClick={(e) => e.stopPropagation()}>
            <button type="button" className="btn sm" onClick={() => setItem(null)}>{en ? 'Close' : 'إغلاق'}</button>
            <h3>{tr(item, 'title')}</h3>
            {item.images.map((im) => <a key={im.id} href={im.src} target="_blank" rel="noopener"><img src={im.src} alt={tr(im, 'alt') || tr(item, 'title')} /></a>)}
            <p>{tr(item, 'desc')}</p>
            <button type="button" className="btn" onClick={quote}>{en ? 'Get a quote' : 'اطلب عرض سعر'}</button>
          </div>
        </div>
      )}
    </section>
  );
}
