'use client';

import { useState, useEffect } from 'react';
import { WaIcon } from './Icons';
// زر واتساب العائم: يختار الزائر نوعه (فرد/شركة) فتُفتح رسالة جاهزة مناسبة (قابلة للتعديل من لوحة التحكم).
export default function WaFab({ t, links }) {
  const [open, setOpen] = useState(false);
  useEffect(() => { const h = (e) => e.key === 'Escape' && setOpen(false); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, []);
  return (
    <div className="wawrap">
      {open && (
        <div className="wapop" role="menu">
          <a role="menuitem" href={links.individual} target="_blank" rel="noopener" onClick={() => setOpen(false)}>{t.pg.waInd}</a>
          <a role="menuitem" href={links.company} target="_blank" rel="noopener" onClick={() => setOpen(false)}>{t.pg.waCo}</a>
        </div>)}
      <button type="button" className="wafab" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t.pg.waChoose}><WaIcon /></button>
    </div>
  );
}
