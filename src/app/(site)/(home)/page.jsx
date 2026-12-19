export const runtime = 'edge';

import Link from 'next/link';
import { company } from '@/config/company';
import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { getServices, getSettings, getPublishedProjects, getPlans, getTestimonials, getVideos } from '@/lib/data';
import { faq } from '@/lib/faq';
import VideoShowcase from '@/components/VideoShowcase';
import GalleryGrid from '@/components/GalleryGrid';
import QuoteForm from '@/components/QuoteForm';
import Reveal from '@/components/Reveal';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const lang = getLang(); const t = messages[lang]; const en = lang === 'en';
  const [{ services, all }, settings, { projects }, plans, testimonials, videos] = await Promise.all([getServices(), getSettings(), getPublishedProjects(), getPlans(), getTestimonials(), getVideos()]);
  const slugById = Object.fromEntries(all.filter((s) => s.id).map((s) => [s.id, s.slug]));
  const items = projects.flatMap((p) => p.images.map((im) => ({ ...im, slug: slugById[p.service_id], title: en ? p.title_en || p.title_ar : p.title_ar || p.title_en })));
  const coverOf = (s) => s.image || projects.find((p) => p.service_id === s.id)?.images[0]?.src || null;
  const about1 = (en ? settings.texts.about1_en : settings.texts.about1_ar) || t.about1;
  const about2 = (en ? settings.texts.about2_en : settings.texts.about2_ar) || t.about2;
  const tag = (en ? settings.texts.hero_tag_en : settings.texts.hero_tag_ar) || t.heroTag;
  const city = company.city[lang], country = company.country[lang];
  // شريط الثقة: عدد المشاريع يظهر فقط إن أدخلتِه من /admin/settings (رقم حقيقي تؤكدينه)
  const projCount = String(settings.texts.stat_projects || '').trim();
  const stats = [{ v: `+${company.yearsExperience}`, l: t.stats.years }, ...(projCount ? [{ v: `+${projCount}`, l: t.stats.projects }] : []), { v: '✓', l: t.stats.warranty }, { v: '✓', l: t.stats.deadlines }];
  const matRaw = (en ? settings.texts.materials_en : settings.texts.materials_ar) || settings.texts.materials_ar || '';
  const materials = matRaw.split('\n').map((x) => x.trim()).filter(Boolean);
  const faqList = faq[lang];
  const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqList.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  const quoteServices = services.map(({ slug, title_ar, title_en }) => ({ slug, title_ar, title_en }));

  return (
    <>
      <section id="home" className="hero">
        {settings.hero && <img className="bg" src={settings.hero} alt="" />}
        <div className="wrap herogrid">
          <div className="herotext">
            <span className="eyebrow">{t.eyebrow}</span>
            <h1>{en ? company.nameEn : company.nameAr}</h1>
            <p>{tag}</p>
            <div className="row">
              <a className="btn" href="#quote">{t.cta1}</a>
              <a className="btn ghost" href="#gallery">{t.cta2}</a>
            </div>
            <ul className="chips2">{t.chips.map((c) => <li key={c}>{c}</li>)}</ul>
          </div>
          <img className="herologo" src={company.logoPath} alt={en ? company.nameEn : company.nameAr} />
        </div>
        {!settings.hero && <span className="badge">{t.illustrative}</span>}
      </section>

      <section className="trust" aria-label="trust">
        <div className="wrap">
          <ul className="stats">
            {stats.map((x, i) => (<Reveal as="li" key={x.l} delay={i * 80}><b className={x.v === '✓' ? 'check' : ''}>{x.v}</b><span>{x.l}</span></Reveal>))}
          </ul>
          {materials.length > 0 && (
            <Reveal className="materials"><h2>{t.materialsTitle}</h2><ul>{materials.map((m) => <li key={m}>{m}</li>)}</ul></Reveal>
          )}
        </div>
      </section>

      <section id="about" className="section about">
        <div className="wrap split">
          <Reveal>
            <span className="kicker">{company.yearsExperience}+</span>
            <h2>{t.aboutTitle}</h2>
            <p>{about1}</p><p>{about2}</p>
          </Reveal>
          <Reveal className="ph" delay={120}>
            {settings.about ? <img src={settings.about} alt={t.aboutTitle} loading="lazy" /> : <span className="badge">{t.illustrative}</span>}
          </Reveal>
        </div>
      </section>

      <section id="services">
        <div className="wrap sechead">
          <Reveal><h2>{t.servicesTitle}</h2><p className="lead">{t.servicesLead}</p></Reveal>
        </div>
        {services.map((s, i) => {
          const img = coverOf(s);
          const media = (
            <div className="ph zoom" key="m">
              {img ? <img src={img} alt={en ? s.title_en : s.title_ar} loading="lazy" /> : <span className="badge">{t.illustrative}</span>}
            </div>
          );
          const text = (
            <div key="t" className="stext">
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
            <Reveal as="article" key={s.slug} className="srow" id={`service-${s.slug}`}>
              <Link href={`/services/${s.slug}`} className="rowlink" aria-label={en ? s.title_en : s.title_ar} />
              {/* الصورة أولًا في المصدر في الصفوف الفردية: تظهر يمين في العربية ويسار في الإنجليزية */}
              <div className="wrap split">{i % 2 === 0 ? [media, text] : [text, media]}</div>
            </Reveal>
          );
        })}
      </section>

      <section id="process" className="section process">
        <div className="wrap">
          <Reveal><h2>{t.processTitle}</h2><p className="lead">{t.processLead}</p></Reveal>
          <ol className="steps">
            {t.steps.map((st, i) => (
              <Reveal as="li" key={st.t} delay={i * 110}>
                <span className="bubble">{i + 1}</span>
                <small>{t.step} {i + 1}</small>
                <h3>{st.t}</h3><p>{st.d}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section id="gallery" className="section">
        <div className="wrap">
          <Reveal><h2>{t.galleryTitle}</h2></Reveal>
          <GalleryGrid items={items} services={all.filter((s) => !s.is_other || items.some((i) => i.slug === s.slug)).map(({ slug, short_ar, short_en }) => ({ slug, short_ar, short_en }))} lang={lang} t={t} />
        </div>
      </section>

      {videos.length > 0 && (
        <section id="videos" className="section videos">
          <div className="wrap">
            <Reveal><h2>{t.videosTitle}</h2><p className="lead">{t.videosLead}</p></Reveal>
            <VideoShowcase videos={videos} lang={lang} t={t} />
          </div>
        </section>
      )}

      <section id="why" className="section why">
        <div className="wrap">
          <Reveal><h2>{t.whyTitle}</h2><p className="lead">{t.whyLead}</p></Reveal>
          <div className="whygrid">
            {t.why.map((w, i) => (
              <Reveal key={w.t} className="whycard" delay={(i % 4) * 90}><h3>{w.t}</h3><p>{w.d}</p></Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="maintenance" className="section maint">
        <div className="wrap">
          <Reveal>
            <h2>{t.mainTitle}</h2><p className="lead">{t.mainLead}</p>
          </Reveal>
          <div className="plans mini">
            {plans.map((p, i) => (
              <Reveal as="article" key={p.id} className={`plan ${p.highlight ? 'hl' : ''}`} delay={i * 100}>
                {p.highlight && <span className="ribbon">{t.featured}</span>}
                <h3>{en ? p.name_en || p.name_ar : p.name_ar}</h3>
                <p className="aud">{en ? p.audience_en || p.audience_ar : p.audience_ar}</p>
              </Reveal>
            ))}
          </div>
          <div className="acts2">
            <Link className="btn" href="/maintenance">{t.viewPlans}</Link>
            <Link className="btn ghost" href="/maintenance#contract-form">{t.requestContract}</Link>
          </div>
        </div>
      </section>

      <section id="testimonials" className="section testi">
        <div className="wrap">
          <Reveal><h2>{t.testiTitle}</h2><p className="lead">{t.testiLead}</p></Reveal>
          {testimonials.length === 0 ? (
            <Reveal className="empty">
              <p>{t.testiEmpty}</p>
              <a className="btn" href={company.whatsappUrl} target="_blank" rel="noopener">{t.testiBtn}</a>
            </Reveal>
          ) : (
            <div className="tgrid">
              {testimonials.map((x, i) => (
                <Reveal as="figure" key={x.id} className="tcard" delay={(i % 3) * 90}>
                  <blockquote>{(en ? x.text_en || x.text_ar : x.text_ar || x.text_en)}</blockquote>
                  <figcaption><b>{x.name}</b>{(en ? x.subtitle_en || x.subtitle_ar : x.subtitle_ar) && <span>{en ? x.subtitle_en || x.subtitle_ar : x.subtitle_ar}</span>}</figcaption>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="faq" className="section faq">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
        <div className="wrap faqwrap">
          <Reveal><h2>{t.faqTitle}</h2><p className="lead">{t.faqLead}</p></Reveal>
          <div className="faqlist">
            {faqList.map(([q, a], i) => (
              <Reveal as="div" key={q} delay={(i % 4) * 60}>
                <details className="faqitem"><summary>{q}</summary><div className="faqa"><p>{a}</p></div></details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="ctaband">
        <Reveal className="wrap ctain">
          <div><h2>{t.ctaTitle}</h2><p>{t.ctaText}</p></div>
          <div className="acts2">
            <a className="btn" href="#quote">{t.cta1}</a>
            <a className="btn ghost" href={company.whatsappUrl} target="_blank" rel="noopener">{t.whatsappNow}</a>
          </div>
        </Reveal>
      </section>

      <section id="contact" className="section contact">
        <div className="wrap split">
          <Reveal className="info">
            <h2>{t.contactTitle}</h2>
            <p className="lead">{t.contactLead}</p>
            <div className="acts2" style={{ margin: '18px 0' }}>
              <a className="btn dark" href={company.telUrl}>{t.callNow}</a>
              <a className="btn wa-btn" href={company.whatsappUrl} target="_blank" rel="noopener">{t.whatsappNow}</a>
            </div>
            <p><b>{t.phoneLabel}:</b> <a href={company.telUrl} dir="ltr">{company.phoneLocal}</a></p>
            <p><b>{t.whatsappLabel}:</b> <a href={company.whatsappUrl} target="_blank" rel="noopener" dir="ltr">{company.phoneLocal}</a></p>
            <p><b>{t.cityLabel}:</b> {city}</p>
            <p><b>{t.countryLabel}:</b> {country}</p>
          </Reveal>
          <Reveal id="quote" className="quotebox" delay={120}>
            <h2>{t.quoteTitle}</h2>
            <QuoteForm services={quoteServices} lang={lang} t={t} />
          </Reveal>
        </div>
      </section>
    </>
  );
}
