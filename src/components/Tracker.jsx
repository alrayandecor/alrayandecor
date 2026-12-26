'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
// يسجّل ضغطات واتساب والاتصال (بدون أي بيانات شخصية) لعرضها في لوحة التحكم، ويرسلها لـ GA/Pixel إن كانا مفعّلين.
export default function Tracker({ lang }) {
  const path = usePathname();
  useEffect(() => {
    const h = (e) => {
      const a = e.target.closest?.('a[href]'); if (!a) return;
      const href = a.getAttribute('href') || '';
      const type = /wa\.me|api\.whatsapp\.com/.test(href) ? 'whatsapp_click' : href.startsWith('tel:') ? 'call_click' : href.startsWith('mailto:') ? 'email_click' : null;
      if (!type) return;
      try { navigator.sendBeacon('/api/event', new Blob([JSON.stringify({ type, path, lang })], { type: 'application/json' })); } catch {}
      try { window.gtag?.('event', type, { page_path: path }); window.fbq?.('trackCustom', type); } catch {}
    };
    document.addEventListener('click', h, true);
    return () => document.removeEventListener('click', h, true);
  }, [path, lang]);
  return null;
}
