export const runtime = 'edge';

import Link from 'next/link';
import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { getServices, getPublishedProjects } from '@/lib/data';
import { seo } from '@/lib/seo';
import PageHero from '@/components/PageHero';
import CtaBand from '@/components/CtaBand';
import Reveal from '@/components/Reveal';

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
        <div className="wrap svcgrid">
          {services.map((s, i) => (
            <Reveal as="article" key={s.slug} className="svccard" delay={(i % 3) * 90}>
              <Link href={`/services/${s.slug}`} className="svcimg">{cover(s) ? <img src={cover(s)} alt={en ? s.title_en : s.title_ar} loading="lazy" /> : <span className="badge">{t.illustrative}</span>}</Link>
              <div className="svcbody"><h3><Link href={`/services/${s.slug}`}>{en ? s.title_en : s.title_ar}</Link></h3><p>{en ? s.summary_en : s.summary_ar}</p>
                <Link className="more" href={`/services/${s.slug}`}>{t.pg.serviceMore} ›</Link></div>
            </Reveal>))}
        </div>
      </section>
      <CtaBand t={t} />
    </>
  );
}
