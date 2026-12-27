'use client';
import { useEffect } from 'react';

const BLANK = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="4" height="3"><rect width="4" height="3" fill="#d8ccbc"/></svg>')}`;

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
