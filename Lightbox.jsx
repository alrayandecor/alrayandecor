'use client';
import { useEffect } from 'react';
// عارض صور بملء الشاشة: السابق/التالي، إغلاق بالزر أو Esc أو الضغط على الخلفية.
export default function Lightbox({ images, index, onIndex, onClose, t, lang }) {
  const n = images.length;
  const go = (d) => onIndex((index + d + n) % n);
  useEffect(() => {
    const rtl = document.documentElement.dir === 'rtl';
    const h = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(rtl ? -1 : 1);
      if (e.key === 'ArrowLeft') go(rtl ? 1 : -1);
    };
    window.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', h); document.body.style.overflow = ''; };
  });
  const im = images[index];
  const alt = (lang === 'en' ? im.alt_en || im.alt_ar : im.alt_ar || im.alt_en) || '';
  return (
    <div className="lb" role="dialog" aria-modal="true" onClick={onClose}>
      <figure onClick={(e) => e.stopPropagation()}>
        <img src={im.src} alt={alt} />
        <figcaption>{im.title ? `${im.title} — ` : ''}{alt} ({index + 1}/{n})</figcaption>
      </figure>
      <button className="x" onClick={onClose} aria-label={t.close}>×</button>
      {n > 1 && <>
        <button className="p" onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label={t.prev}>{lang === 'ar' ? '›' : '‹'}</button>
        <button className="n" onClick={(e) => { e.stopPropagation(); go(1); }} aria-label={t.next}>{lang === 'ar' ? '‹' : '›'}</button>
      </>}
    </div>
  );
}
