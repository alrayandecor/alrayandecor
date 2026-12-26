'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { company } from '@/config/company';
import { NAV_HREF, NAV_ALL, NAV_PRIMARY, NAV_MORE } from '@/config/nav';
import ThemeToggle from './ThemeToggle';

export default function Header({ lang, t }) {
  const [open, setOpen] = useState(false); const [more, setMore] = useState(false);
  const router = useRouter(); const path = usePathname();
  const [scrolled, setScrolled] = useState(false); const moreRef = useRef(null);
  useEffect(() => { const h = () => setScrolled(window.scrollY > 8); h(); window.addEventListener('scroll', h, { passive: true }); return () => window.removeEventListener('scroll', h); }, []);
  useEffect(() => { setOpen(false); setMore(false); }, [path]);
  useEffect(() => {
    const h = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !moreRef.current?.contains(e.target)) setMore(false); };
    document.addEventListener('mousedown', h); document.addEventListener('keydown', h);
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', h); };
  }, []);
  const switchLang = () => { document.cookie = `lang=${lang === 'ar' ? 'en' : 'ar'}; path=/; max-age=31536000; samesite=lax`; router.refresh(); };
  const active = (k) => (k === 'home' ? path === '/' : path.startsWith(NAV_HREF[k]));
  const label = (k) => t.navShort[k] || t.navx[k];
  return (
    <header className={`header ${scrolled ? 'scrolled' : ''}`}>
      <div className="wrap">
        <Link href="/" className="brand" onClick={() => setOpen(false)}>
          <img src={company.logoPath} alt={lang === 'ar' ? company.nameAr : company.nameEn} />
          <span><b>{company.nameAr}</b><small>{company.nameEn}</small></span>
        </Link>
        <nav className={`nav ${open ? 'open' : ''}`} aria-label="main">
          {/* سطح المكتب: الأقسام الرئيسية + «المزيد». الجوال: كل الأقسام الاثنا عشر في قائمة واحدة */}
          {NAV_ALL.map((k) => (
            <Link key={k} href={NAV_HREF[k]} className={`${NAV_PRIMARY.includes(k) ? '' : 'moreonly'} ${active(k) ? 'cur' : ''}`} aria-current={active(k) ? 'page' : undefined}>
              <span className="lg-only">{NAV_PRIMARY.includes(k) ? label(k) : t.navx[k]}</span><span className="sm-only">{t.navx[k]}</span>
            </Link>))}
          <div className="moredd" ref={moreRef}>
            <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className={NAV_MORE.some(active) ? 'cur' : ''}>{t.navx.more} ▾</button>
            {more && <div className="ddmenu">{NAV_MORE.map((k) => <Link key={k} href={NAV_HREF[k]} className={active(k) ? 'cur' : ''}>{t.navx[k]}</Link>)}</div>}
          </div>
        </nav>
        <button className="lang" onClick={switchLang} aria-label="Switch language">{lang === 'ar' ? 'AR | EN' : 'EN | AR'}</button>
        <ThemeToggle t={t} />
        <button className="burger" aria-label={t.menu} aria-expanded={open} onClick={() => setOpen(!open)}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={open ? 'M5 5l14 14M19 5L5 19' : 'M3 6h18M3 12h18M3 18h18'} /></svg>
        </button>
      </div>
    </header>
  );
}
