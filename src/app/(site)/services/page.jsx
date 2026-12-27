export const runtime = 'edge';

import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { getServices, getPublishedProjects } from '@/lib/data';
import { seo } from '@/lib/seo';
import PageHero from '@/components/PageHero';
import CtaBand from '@/components/CtaBand';
import ServiceCards from '@/components/ServiceCards';

export const dynamic = 'force-dynamic';
export async function generateMetadata() { return seo('services', getLang(), '/services'); }

export default async function Services() {
  const lang = getLang(); const t = messages[lang]; const en = lang === 'en';
  const [{ services }, { projects }] = await Promise.all([getServices(), getPublishedProjects()]);
  const cover = (s) => s.image || projects.find((p) => p.service_id === s.id)?.images[0]?.src || null;
  return (
    <>
      <PageHero title={t.navx.services} lead={t.pg.servicesLead} />
      <section className="section">
        <div className="wrap"><ServiceCards quoteLabel={t.requestQuote} closeLabel={t.close} items={services.map((s) => ({ id: s.slug, title: en ? s.title_en : s.title_ar, img: cover(s), desc: en ? s.summary_en : s.summary_ar, list: en ? s.items_en : s.items_ar, quote: `/services/${s.slug}#quote`, more: { href: `/services/${s.slug}`, label: t.pg.serviceMore || t.viewWorks } }))} /></div>
      </section>
      <CtaBand t={t} />
    </>
  );
}
