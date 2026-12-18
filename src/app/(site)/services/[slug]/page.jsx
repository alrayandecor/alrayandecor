export const runtime = 'edge';

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { company } from '@/config/company';
import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { getServices, getPublishedProjects } from '@/lib/data';
import ProjectImages from '@/components/ProjectImages';
import QuoteForm from '@/components/QuoteForm';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const lang = getLang(); const { services } = await getServices();
  const s = services.find((x) => x.slug === params.slug);
  if (!s) return {};
  const en = lang === 'en';
  const name = en ? s.title_en : s.title_ar;
  const title = en ? `${name} in Madinah` : `${name} في المدينة المنورة`;
  const description = en ? `${name} in Madinah by AL RAYAN Furniture & Decor. ${s.summary_en} Request your quote.` : `${name} في المدينة المنورة من الريان للأثاث والديكور. ${s.summary_ar} اطلب عرض سعرك الآن.`;
  return { title, description, alternates: { canonical: `/services/${s.slug}` }, openGraph: { title, description, images: [company.logoPath] } };
}

export default async function ServicePage({ params }) {
  const lang = getLang(); const t = messages[lang]; const en = lang === 'en';
  const [{ services }, { projects }] = await Promise.all([getServices(), getPublishedProjects()]);
  const s = services.find((x) => x.slug === params.slug);
  if (!s) notFound();
  const mine = projects.filter((p) => p.service_id === s.id);
  return (
    <>
      <section className="shero">
        <div className="wrap">
          <h1>{en ? s.title_en : s.title_ar}</h1>
          <p>{en ? s.summary_en : s.summary_ar}</p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 22 }}>
            <a className="btn ghost" href="/#contact">{t.contactUs}</a>
            <a className="btn" href="#quote">{t.requestQuote}</a>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          <h2>{t.detailsTitle}</h2>
          <ul style={{ columns: '2 260px', paddingInlineStart: 20 }}>{(en ? s.items_en : s.items_ar).map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <h2>{t.projectsTitle}</h2>
          {mine.length === 0 ? <div className="empty">{t.emptyCategory}</div> : mine.map((p) => {
            const title = en ? p.title_en || p.title_ar : p.title_ar || p.title_en;
            const desc = en ? p.desc_en || p.desc_ar : p.desc_ar || p.desc_en;
            return (
              <div className="pj" key={p.id}>
                <h3>{title}</h3>{desc && <p className="lead">{desc}</p>}
                <ProjectImages images={p.images} title={title} lang={lang} t={t} />
              </div>
            );
          })}
        </div>
      </section>
      <section id="quote" className="section why">
        <div className="wrap" style={{ maxWidth: 760 }}>
          <h2>{t.quoteTitle}</h2>
          <QuoteForm services={services.map(({ slug, title_ar, title_en }) => ({ slug, title_ar, title_en }))} lang={lang} t={t} defaultService={s.slug} />
          <p style={{ marginTop: 22 }}><Link href="/">{t.backHome}</Link></p>
        </div>
      </section>
    </>
  );
}
