export const runtime = 'edge';

import { company } from '@/config/company';
import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { getServices, getPlans } from '@/lib/data';
import MaintenancePlans from '@/components/MaintenancePlans';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const lang = getLang(); const en = lang === 'en';
  const title = en ? 'Annual Maintenance & Warranty Contracts in Madinah' : 'عقود الصيانة والضمان السنوية للأثاث والمطابخ والأبواب في المدينة المنورة';
  const description = en
    ? 'Periodic maintenance and extended warranty plans for furniture, kitchens and wooden doors, for homes, hotels and companies in Madinah and Saudi Arabia. Request your contract.'
    : 'باقات صيانة دورية وضمان ممتد للأثاث والمطابخ والأبواب الخشبية للمنازل والفنادق والشركات في المدينة المنورة والسعودية. اطلب التعاقد الآن.';
  return { title, description, alternates: { canonical: '/maintenance' }, openGraph: { title, description, images: [company.logoPath] } };
}

export default async function MaintenancePage() {
  const lang = getLang(); const t = messages[lang];
  const [{ services }, plans] = await Promise.all([getServices(), getPlans()]);
  return (
    <>
      <section className="shero">
        <div className="wrap">
          <h1>{t.mainTitle}</h1>
          <p>{t.mainLead}</p>
        </div>
      </section>
      <section className="section maint">
        <div className="wrap">
          <MaintenancePlans plans={plans} services={services.map(({ slug, title_ar, title_en }) => ({ slug, title_ar, title_en }))} lang={lang} t={t} />
        </div>
      </section>
    </>
  );
}
