export const runtime = 'edge';

import Link from 'next/link';
import { company } from '@/config/company';
import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';

// صفحة 404 مخصصة بشعار الريان (عربي/إنجليزي حسب لغة الزائر).
export default function NotFound() {
  const lang = getLang(); const t = messages[lang];
  return (
    <main className="nf">
      <img src={company.logoPath} alt={lang === 'en' ? company.nameEn : company.nameAr} />
      <p className="nfcode">404</p>
      <h1>{t.nf.title}</h1>
      <p>{t.nf.text}</p>
      <div className="acts2" style={{ justifyContent: 'center' }}>
        <Link className="btn" href="/">{t.nf.home}</Link>
        <a className="btn wa-btn" href={company.whatsappUrl} target="_blank" rel="noopener">{t.whatsappNow}</a>
      </div>
    </main>
  );
}
