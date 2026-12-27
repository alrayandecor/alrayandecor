'use client';
import { useEffect } from 'react';

const BLANK = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#E9E0D4"/><g transform="translate(176 126) scale(2)" fill="none" stroke="#7A5638" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></g></svg>')}`;

// صورة بديلة لأي صورة يتعذر تحميلها
export default function ImgFallback() {
  useEffect(() => {
    const fix = (img) => { if (img.src !== BLANK) img.src = BLANK; };
    const onError = (e) => { if (e.target.tagName === 'IMG') fix(e.target); };
    document.addEventListener('error', onError, true);
    document.querySelectorAll('img').forEach((i) => { if (i.complete && !i.naturalWidth && i.loading !== 'lazy') fix(i); });
    return () => document.removeEventListener('error', onError, true);
  }, []);
  return null;
}
