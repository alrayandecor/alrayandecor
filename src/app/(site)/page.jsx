export const runtime = 'edge';

import Link from 'next/link';
import { company } from '@/config/company';
import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { getServices, getSettings, getPublishedProjects } from '@/lib/data';
import GalleryGrid from '@/components/GalleryGrid';
import QuoteForm from '@/components/QuoteForm';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const lang = getLang(); const t = messages[lang]; const en = lang === 'en';
  const [{ services }, settings, { projects }] = await Promise.all([getServices(), getSettings(), getPublishedProjects()]);
  const slugById = Object.fromEntries(services.filter((s) => s.id).map((s) => [s.id, s.slug]));
  const items = projects.flatMap((p) => p.images.map((im) => ({ ...im, slug: slugById[p.service_id], title: en ? p.title_en || p.title_ar : p.title_ar || p.title_en })));
  const coverOf = (s) => s.image || projects.find((p) => p.service_id === s.id)?.images[0]?.src || null;
  const about1 = (en ? settings.texts.about1_en : settings.texts.about1_ar) || t.about1;
  const about2 = (en ? settings.texts.about2_en : settings.texts.about2_ar) || t.about2;
  const tag = (en ? settings.texts.hero_tag_en : settings.texts.hero_tag_ar) || t.heroTag;
  const city = company.city[lang], country = company.country[lang];

  return (
    <>
      <section id="home" className="hero">
        {settings.hero && <img className="bg" src={settings.hero} alt="" />}
        <div className="wrap herogrid">
          <div>
            <h1>{en ? company.nameEn : company.nameAr}</h1>
            <p>{tag}</p>
            <div className="row">
              <a className="btn" href="#gallery">{t.viewWork}</a>
              <a className="btn ghost" href="#contact">{t.contactUs}</a>
            </div>
          </div>
          <img className="herologo" src={company.logoPath} alt={en ? company.nameEn : company.nameAr} />
        </div>
        {!settings.hero && <span className="badge">{t.illustrative}</span>}
      </section>

      <section id="about" className="section about">
        <div className="wrap split">
          <div>
            <h2>{t.aboutTitle}</h2>
            <p>{about1}</p><p>{about2}</p>
          </div>
          <div className="ph">
            {settings.about ? <img src={settings.about} alt={t.aboutTitle} loading="lazy" /> : <span className="badge">{t.illustrative}</span>}
          </div>
        </div>
      </section>

      <section id="services">
        <div className="wrap" style={{ padding: '70px 0 34px' }}>
          <h2>{t.servicesTitle}</h2><p className="lead">{t.servicesLead}</p>
        </div>
        {services.map((s, i) => {
          const img = coverOf(s);
          const media = (
            <div className="ph" key="m">
              {img ? <img src={img} alt={en ? s.title_en : s.title_ar} loading="lazy" /> : <span className="badge">{t.illustrative}</span>}
            </div>
          );
          const text = (
            <div key="t">
              <h3>{en ? s.title_en : s.title_ar}</h3>
              <p>{en ? s.summary_en : s.summary_ar}</p>
              <ul>{(en ? s.items_en : s.items_ar).map((x) => <li key={x}>{x}</li>)}</ul>
              <div className="links">
                <Link href={`/services/${s.slug}`}>{t.viewWorks}</Link>
                <Link href={`/services/${s.slug}#quote`}>{t.requestQuote}</Link>
              </div>
            </div>
          );
          return (
            <article key={s.slug} className="srow" id={`service-${s.slug}`}>
              <Link href={`/services/${s.slug}`} className="rowlink" aria-label={en ? s.title_en : s.title_ar} />
              {/* الصورة أولًا في المصدر في الصفوف الفردية: تظهر يمين في العربية ويسار في الإنجليزية */}
              <div className="wrap split">{i % 2 === 0 ? [media, text] : [text, media]}</div>
            </article>
          );
        })}
      </section>

      <section id="gallery" className="section">
        <div className="wrap">
          <h2>{t.galleryTitle}</h2>
          <GalleryGrid items={items} services={services.map(({ slug, short_ar, short_en }) => ({ slug, short_ar, short_en }))} lang={lang} t={t} />
        </div>
      </section>

      <section id="why" className="section why">
        <div className="wrap">
          <h2>{t.whyTitle}</h2>
          <div className="whylist">{t.why.map((w) => <div key={w}>{w}</div>)}</div>
        </div>
      </section>

      <section id="contact" className="section contact">
        <div className="wrap split">
          <div className="info">
            <h2>{t.contactTitle}</h2>
            <p className="lead">{t.contactLead}</p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', margin: '18px 0' }}>
              <a className="btn dark" href={company.telUrl}>{t.callNow}</a>
              <a className="btn" href={company.whatsappUrl} target="_blank" rel="noopener">{t.whatsappNow}</a>
            </div>
            <p><b>{t.phoneLabel}:</b> <a href={company.telUrl} dir="ltr">{company.phoneLocal}</a></p>
            <p><b>{t.whatsappLabel}:</b> <a href={company.whatsappUrl} target="_blank" rel="noopener" dir="ltr">{company.phoneLocal}</a></p>
            <p><b>{t.cityLabel}:</b> {city}</p>
            <p><b>{t.countryLabel}:</b> {country}</p>
          </div>
          <div id="quote">
            <h2>{t.quoteTitle}</h2>
            <QuoteForm services={services.map(({ slug, title_ar, title_en }) => ({ slug, title_ar, title_en }))} lang={lang} t={t} />
          </div>
        </div>
      </section>
    </>
  );
}
