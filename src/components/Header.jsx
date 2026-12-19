'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { company } from '@/config/company';
import ThemeToggle from './ThemeToggle';

const keys = ['home', 'about', 'services', 'gallery', 'why', 'maintenance', 'contact', 'quote'];
const href = (k) => (k === 'maintenance' ? '/maintenance' : `/#${k}`);
export default function Header({ lang, t }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => { const h = () => setScrolled(window.scrollY > 8); h(); window.addEventListener('scroll', h, { passive: true }); return () => window.removeEventListener('scroll', h); }, []);
  const switchLang = () => {
    document.cookie = `lang=${lang === 'ar' ? 'en' : 'ar'}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  };
  return (
    <header className={`header ${scrolled ? 'scrolled' : ''}`}>
      <div className="wrap">
        <Link href="/" className="brand" onClick={() => setOpen(false)}>
          <img src={company.logoPath} alt={lang === 'ar' ? company.nameAr : company.nameEn} />
          <span><b>{company.nameAr}</b><small>{company.nameEn}</small></span>
        </Link>
        <nav className={`nav ${open ? 'open' : ''}`} aria-label="main">
          {keys.map((k) => (<a key={k} href={href(k)} onClick={() => setOpen(false)}>{t.nav[k]}</a>))}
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
