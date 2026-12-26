import Link from 'next/link';
import { company } from '@/config/company';
// دعوة للتواصل في نهاية الصفحات: مسار الشركات + واتساب + اتصال
export default function CtaBand({ t, waCompany }) {
  return (
    <section className="ctaband">
      <div className="wrap ctain">
        <div><h2>{t.ctaTitle}</h2><p>{t.ctaText}</p></div>
        <div className="acts2">
          <Link className="btn" href="/request#company">{t.hero2.companyBtn}</Link>
          <a className="btn ghost" href={waCompany || company.whatsappUrl} target="_blank" rel="noopener">{t.whatsappNow}</a>
          <a className="btn ghost" href={company.telUrl}>{t.callNow}</a>
        </div>
      </div>
    </section>
  );
}
