'use client';
import { usePathname } from 'next/navigation';
import { faq } from '@/lib/faq';

export default function Faq({ lang, title, global = false }) {
  const path = usePathname();
  if (global && (path === '/' || path === '/partners')) return null;
  return (
    <section id="faq" className="section">
      <div className="wrap faq2">
        <h2>{title}</h2>
        {faq[lang].map(([q, a]) => <details key={q} name="faq"><summary>{q}</summary><p>{a}</p></details>)}
      </div>
    </section>
  );
}
