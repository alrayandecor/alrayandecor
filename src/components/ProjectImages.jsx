'use client';
import { useState } from 'react';
import Lightbox from './Lightbox';
export default function ProjectImages({ images, title, lang, t }) {
  const [open, setOpen] = useState(null);
  const list = images.map((i) => ({ ...i, title }));
  return (
    <>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))' }}>
        {list.map((i, idx) => (
          <button key={i.id} className="tile" style={{ aspectRatio: '4/3' }} onClick={() => setOpen(idx)} aria-label={title}>
            <img src={i.thumb} alt={(lang === 'en' ? i.alt_en || i.alt_ar : i.alt_ar || i.alt_en) || title} loading="lazy" />
          </button>
        ))}
      </div>
      {open !== null && <Lightbox images={list} index={open} onIndex={setOpen} onClose={() => setOpen(null)} t={t} lang={lang} />}
    </>
  );
}
