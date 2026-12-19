'use client';

import { useEffect, useState } from 'react';
// الوضع الليلي/النهاري. الافتراضي نهاري (هوية الموقع)، ويُحفظ اختيار الزائر.
export default function ThemeToggle({ t }) {
  const [theme, setTheme] = useState('light');
  useEffect(() => { setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'); }, []);
  const toggle = () => {
    const n = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = n; setTheme(n);
    try { localStorage.setItem('theme', n); } catch {}
  };
  const label = theme === 'dark' ? t.theme.toLight : t.theme.toDark;
  return (
    <button type="button" className="themebtn" onClick={toggle} aria-label={label} title={label}>
      {theme === 'dark'
        ? <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
        : <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" /></svg>}
    </button>
  );
}
