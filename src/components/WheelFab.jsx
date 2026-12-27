'use client';

import { createPortal } from 'react-dom';
import { useEffect, useState } from 'react';
import { SLOTS, STORAGE, pickSlot, makeCode, canSpin, todayKey, finalRotation, readPrize, savePrize } from '@/lib/wheel';

// ألوان الشرائح الست (خشبي/ذهبي/كريمي) بالتبادل: [لون الخلفية، لون النص]
const COLORS = [['#B8892F', '#ffffff'], ['#6B4528', '#F6EAD0'], ['#EBDDC2', '#2E1B0E'], ['#8F6A1F', '#ffffff'], ['#3A2415', '#F6EAD0'], ['#D9B76A', '#2E1B0E']];
const pt = (r, deg) => { const a = (deg * Math.PI) / 180; return [150 + r * Math.sin(a), 150 - r * Math.cos(a)]; };
const slicePath = (i) => { const [x1, y1] = pt(140, i * 60 - 30); const [x2, y2] = pt(140, i * 60 + 30); return `M150 150 L${x1.toFixed(2)} ${y1.toFixed(2)} A140 140 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`; };

export default function WheelFab({ lang, t }) {
  const w = t.wheel; const en = lang === 'en';
  const [open, setOpen] = useState(false);
  const [rot, setRot] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [used, setUsed] = useState(false);
  const [prize, setPrize] = useState(null);
  const [landed, setLanded] = useState(null); // رقم الشريحة بعد انتهاء الدوران
  const [copied, setCopied] = useState(false);
  const dur = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 700 : 4000;

  const refresh = () => { try { setUsed(!canSpin(localStorage.getItem(STORAGE.last))); } catch {} setPrize(readPrize()); };
  useEffect(() => { if (open) { refresh(); setLanded(null); } }, [open]);
  useEffect(() => { const h = (e) => e.key === 'Escape' && setOpen(false); if (open) { window.addEventListener('keydown', h); document.body.style.overflow = 'hidden'; } return () => { window.removeEventListener('keydown', h); document.body.style.overflow = ''; }; }, [open]);

  const spin = () => {
    if (spinning || used) return;
    const idx = pickSlot();
    // نسجّل المحاولة والجائزة فورًا (قبل انتهاء الحركة) حتى لا يمكن تكرار المحاولة بإعادة تحميل الصفحة
    try { localStorage.setItem(STORAGE.last, todayKey()); } catch {}
    const kind = SLOTS[idx].kind;
    if (kind) savePrize({ code: makeCode(kind), kind, ar: SLOTS[idx].full_ar, en: SLOTS[idx].full_en, at: Date.now() });
    setSpinning(true); setUsed(true);
    setRot((r) => finalRotation(r, idx, (Math.random() - 0.5) * 36));
    setTimeout(() => { setSpinning(false); setLanded(idx); setPrize(readPrize()); }, dur + 150);
  };
  const copy = async () => { try { await navigator.clipboard.writeText(prize.code); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {} };
  const toForm = () => { setOpen(false); document.getElementById('quote')?.scrollIntoView({ behavior: 'smooth' }); if (!document.getElementById('quote')) location.href = '/#quote'; };

  const showResult = !spinning && (landed !== null || used);
  const won = showResult && prize;
  return (
    <>
      <button type="button" className="wheelfab" onClick={() => setOpen(true)} aria-label={w.fab} title={w.fab}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="1.4" /><circle cx="12" cy="12" r="2.6" fill="currentColor" /></svg>
      </button>
      {/* النافذة خارج حاوية الأزرار العائمة حتى لا ترث مقاس أيقوناتها */}
      {open && createPortal((
        <div className="wheelov" role="dialog" aria-modal="true" aria-label={w.title} onClick={() => !spinning && setOpen(false)}>
          <div className="wheelbox" onClick={(e) => e.stopPropagation()}>
            <button className="wclose" onClick={() => setOpen(false)} aria-label={w.close} disabled={spinning}>×</button>
            <h3>{w.title}</h3>
            <p className="wlead">{w.lead}</p>
            <div className="wheelwrap">
              <svg viewBox="0 0 300 300" className="wheelsvg" role="img" aria-label={w.title}>
                <g style={{ transform: `rotate(${rot}deg)`, transformOrigin: '150px 150px', transition: spinning ? `transform ${dur}ms cubic-bezier(.25,.6,.25,1)` : 'none' }}>
                  <circle cx="150" cy="150" r="146" fill="#2E1B0E" />
                  {SLOTS.map((s, i) => {
                    const [big, small] = en ? s.en : s.ar;
                    // خانة «جرّب غدًا» تُقرأ من أعلى لأسفل، أما خانات الخصم فيظهر الوصف أعلى الرقم
                    const [top, bottom] = s.kind ? [small, big] : [big, small];
                    return (
                      <g key={s.id}>
                        <path d={slicePath(i)} fill={COLORS[i][0]} stroke="#F6EAD0" strokeWidth="2.5" />
                        {/* النص أفقي ومنتصب عند أعلى الشريحة: الرقم كبير في الوسط والوصف أسفله بخط واضح */}
                        <g transform={`rotate(${i * 60} 150 150)`} fill={COLORS[i][1]} textAnchor="middle" style={{ fontFamily: 'Cairo, "IBM Plex Sans Arabic", sans-serif', fontWeight: 800 }}>
                          <text x="150" y="44" fontSize={top.length > 9 ? (en ? 13.5 : 17) : 22}>{top}</text>
                          <text x="150" y="80" fontSize={bottom.length > 6 ? 17 : bottom.length > 3 ? 31 : 37}>{bottom}</text>
                        </g>
                      </g>
                    );
                  })}
                  <circle cx="150" cy="150" r="140" fill="none" stroke="#D9B76A" strokeWidth="3" />
                </g>
                <circle cx="150" cy="150" r="54" fill="#FBF6EC" stroke="#B8892F" strokeWidth="5" />
                <image href="/logo.png" x="106" y="106" width="88" height="88" preserveAspectRatio="xMidYMid meet" />
                <polygon points="134,0 166,0 150,24" fill="#B8892F" stroke="#2E1B0E" strokeWidth="2.5" strokeLinejoin="round" />
              </svg>
            </div>
            <div aria-live="polite">
              {showResult ? (won ? (
                <div className="wres win">
                  <b>{used && landed === null ? w.usedPrize : w.win} {en ? prize.en : prize.ar}</b>
                  <div className="wcode"><span>{w.code}:</span> <code dir="ltr">{prize.code}</code> <button type="button" className="btn sm" onClick={copy}>{copied ? w.copied : w.copy}</button></div>
                  <p>{w.use}</p>
                  <button type="button" className="btn wa-btn" onClick={toForm}>{w.toForm}</button>
                </div>
              ) : (
                <div className="wres"><b>{landed !== null ? w.tryAgain : w.used}</b></div>
              )) : (
                <button type="button" className="btn wspin" onClick={spin} disabled={spinning || used}>{spinning ? w.spinning : w.spin}</button>
              )}
            </div>
            <small className="wterms">{w.terms}</small>
          </div>
        </div>
      ), document.body)}
    </>
  );
}
