'use client';
import { useEffect, useRef } from 'react';
// يظهر العنصر بنعومة عند دخوله الشاشة. بدون JavaScript أو مع تقليل الحركة يظهر المحتوى مباشرة (انظر globals.css).
export default function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (!('IntersectionObserver' in window)) { el.classList.add('in'); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('in'); io.disconnect(); } }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={`rv ${className}`} style={{ '--d': `${delay}ms` }} {...rest}>{children}</Tag>;
}
