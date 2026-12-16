'use client';
import { useState, useMemo } from 'react';
import Lightbox from './Lightbox';
// items: صور حقيقية من المشاريع المنشورة. إن لم توجد، تظهر بدائل موسومة "صورة توضيحية" مع التنبيه.
export default function GalleryGrid({ items, services, lang, t }) {
  const [cat, setCat] = useState('all');
  const [open, setOpen] = useState(null);
  const real = items.length > 0;
  const data = useMemo(() => real ? items : Array.from({ length: 8 }, (_, i) => ({ id: `ph${i}`, slug: services[i % services.length].slug, fake: true })), [items, services, real]);
  const shown = data.filter((i) => cat === 'all' || i.slug === cat);
  return (
    <>
      {!real && <p className="notice">{t.notice}</p>}
      <div className="chips" role="tablist">
        <button className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>{t.all}</button>
        {services.map((s) => (
          <button key={s.slug} className={`chip ${cat === s.slug ? 'on' : ''}`} onClick={() => setCat(s.slug)}>{lang === 'en' ? s.short_en : s.short_ar}</button>
        ))}
      </div>
      {shown.length === 0 ? <div className="empty">{t.emptyCategory}</div> : (
        <div className="grid">
          {shown.map((i, idx) => i.fake ? (
            <div key={i.id} className="tile fake ph" style={{ aspectRatio: '1/1' }}><span className="badge">{t.illustrative}</span></div>
          ) : (
            <button key={i.id} className="tile" onClick={() => setOpen(idx)} aria-label={i.title}>
              <img src={i.thumb} alt={(lang === 'en' ? i.alt_en || i.alt_ar : i.alt_ar || i.alt_en) || i.title} loading="lazy" />
            </button>
          ))}
        </div>
      )}
      {open !== null && real && <Lightbox images={shown} index={open} onIndex={setOpen} onClose={() => setOpen(null)} t={t} lang={lang} />}
    </>
  );
}
