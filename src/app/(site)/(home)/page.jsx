export const runtime = 'edge';

import Link from 'next/link';
import { company } from '@/config/company';
import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { getServices, getSettings, getPublishedProjects, getPlans, getTestimonials, getVideos, getContent, getSections, getPartnersData } from '@/lib/data';
import { faq } from '@/lib/faq';
import VideoShowcase from '@/components/VideoShowcase';
import QuoteForm from '@/components/QuoteForm';
import Reveal from '@/components/Reveal';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const lang = getLang(); const t = messages[lang]; const en = lang === 'en';
  const [{ services, all }, settings, { projects }, plans, testimonials, videos, c, sections, { partners }] =
    await Promise.all([getServices(), getSettings(), getPublishedProjects(), getPlans(), getTestimonials(), getVideos(), getContent(), getSections(), getPartnersData()]);
  const coverOf = (s) => s.image || projects.find((p) => p.service_id === s.id)?.images[0]?.src || null;
  const wa = (k) => `${company.whatsappUrl}?text=${encodeURIComponent((en ? settings.texts[`wa_${k}_en`] : settings.texts[`wa_${k}_ar`]) || t.waMsg[k])}`;
  const city = company.city[lang], country = company.country[lang];
  const projCount = String(settings.texts.stat_projects || '').trim(); // يظهر فقط إن أدخلتِ رقمًا حقيقيًا من /admin/settings
  const stats = [{ v: `+${company.yearsExperience}`, l: t.stats.years }, ...(projCount ? [{ v: `+${projCount}`, l: t.stats.projects }] : []), { v: '✓', l: t.stats.warranty }, { v: '✓', l: t.stats.deadlines }];
  const matRaw = (en ? settings.texts.materials_en : settings.texts.materials_ar) || settings.texts.materials_ar || '';
  const materials = matRaw.split('\n').map((x) => x.trim()).filter(Boolean);
  const faqList = faq[lang];
  const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqList.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  const quoteServices = services.map(({ slug, title_ar, title_en }) => ({ slug, title_ar, title_en }));
  const featured = (projects.filter((p) => p.show_on_home).length ? projects.filter((p) => p.show_on_home) : projects).slice(0, 8);

  const N = {
    trust: (
      <section key="trust" className="trust" aria-label="trust"><div className="wrap">
        <ul className="stats">{stats.map((x, i) => (<Reveal as="li" key={x.l} delay={i * 80}><b className={x.v === '✓' ? 'check' : ''}>{x.v}</b><span>{x.l}</span></Reveal>))}</ul>
        {materials.length > 0 && <Reveal className="materials"><h2>{t.materialsTitle}</h2><ul>{materials.map((m) => <li key={m}>{m}</li>)}</ul></Reveal>}
      </div></section>),
    intro: (
      <section key="intro" id="about" className="section about"><div className="wrap split">
        <Reveal><span className="kicker">{company.yearsExperience}+</span><h2>{c('home.intro.title', lang)}</h2>
          <ul className="checks light">{c.lines('home.intro.points', lang).map((x) => <li key={x}>{x}</li>)}</ul>
          <Link className="btn ghost" href="/about">{t.learnMore}</Link></Reveal>
        <Reveal className="ph" delay={120}>{settings.about ? <img src={settings.about} alt={t.navx.about} loading="lazy" /> : <span className="badge">{t.illustrative}</span>}</Reveal>
      </div></section>),
    services: (
      <section key="services" id="services">
        <div className="wrap sechead"><Reveal><h2>{t.servicesTitle}</h2><p className="lead">{t.servicesLead}</p></Reveal></div>
        {services.map((s, i) => {
          const img = coverOf(s);
          const media = (<div className="ph zoom" key="m">{img ? <img src={img} alt={en ? s.title_en : s.title_ar} loading="lazy" /> : <span className="badge">{t.illustrative}</span>}</div>);
          const text = (<div key="t" className="stext"><h3>{en ? s.title_en : s.title_ar}</h3><p>{en ? s.summary_en : s.summary_ar}</p>
            <ul>{(en ? s.items_en : s.items_ar).map((x) => <li key={x}>{x}</li>)}</ul>
            <div className="links"><Link href={`/services/${s.slug}`}>{t.viewWorks}</Link><Link href={`/services/${s.slug}#quote`}>{t.requestQuote}</Link></div></div>);
          return (
            <Reveal as="article" key={s.slug} className="srow" id={`service-${s.slug}`}>
              <Link href={`/services/${s.slug}`} className="rowlink" aria-label={en ? s.title_en : s.title_ar} />
              <div className="wrap split">{i % 2 === 0 ? [media, text] : [text, media]}</div>
            </Reveal>);
        })}
      </section>),
    projects: (
      <section key="projects" id="projects" className="section projband"><div className="wrap">
        <Reveal><span className="eyebrow">{t.navx.projects}</span><h2>{c('projects.title', lang)}</h2><p className="lead">{c('home.projects.cta', lang)}</p>
          <ul className="chips3">{c.lines('projects.scope', lang).slice(0, 6).map((x) => <li key={x}>{x}</li>)}</ul>
          <div className="acts2"><Link className="btn" href="/request#company">{t.hero2.companyBtn}</Link><Link className="btn ghost" href="/projects-contracting">{t.learnMore}</Link></div></Reveal>
      </div></section>),
    featured: (
      <section key="featured" id="gallery" className="section"><div className="wrap">
        <Reveal><h2>{t.galleryTitle}</h2></Reveal>
        {featured.length === 0 ? (<><p className="notice">{t.notice}</p><div className="grid">{Array.from({ length: 8 }, (_, i) => <div key={i} className="tile fake ph"><span className="badge">{t.illustrative}</span></div>)}</div></>)
          : (<div className="grid">{featured.map((p) => (<Link key={p.id} href="/portfolio" className="tile" aria-label={en ? p.title_en || p.title_ar : p.title_ar}><img src={p.images[0].thumb} alt={(en ? p.images[0].alt_en || p.images[0].alt_ar : p.images[0].alt_ar) || p.title_ar} loading="lazy" /></Link>))}</div>)}
        <div className="acts2" style={{ marginTop: 22 }}><Link className="btn" href="/portfolio">{t.viewFullPortfolio}</Link></div>
      </div></section>),
    partners: (
      <section key="partners" id="partners" className="section why"><div className="wrap">
        <Reveal><h2>{c('home.partners.line', lang)}</h2>
          {partners.length > 0 ? <div className="logogrid small">{partners.map((p) => (<div key={p.id} className="logocard">{p.logo ? <img src={p.logo} alt={en ? p.name_en || p.name_ar : p.name_ar} loading="lazy" /> : <b>{en ? p.name_en || p.name_ar : p.name_ar}</b>}</div>))}</div>
            : <p className="lead">{c('partners.empty', lang)}</p>}
          <div className="acts2"><Link className="btn" href="/partners">{t.navx.partners}</Link><Link className="btn dark" href="/request#company">{t.contactForCoop}</Link></div></Reveal>
      </div></section>),
    process: (
      <section key="process" id="process" className="section process"><div className="wrap">
        <Reveal><h2>{t.processTitle}</h2><p className="lead">{t.processLead}</p></Reveal>
        <ol className="steps">{t.steps.map((st, i) => (<Reveal as="li" key={st.t} delay={i * 110}><span className="bubble">{i + 1}</span><small>{t.step} {i + 1}</small><h3>{st.t}</h3><p>{st.d}</p></Reveal>))}</ol>
        <div className="acts2" style={{ marginTop: 22 }}><Link className="btn ghost-d" href="/quality">{t.navx.quality}</Link></div>
      </div></section>),
    why: (
      <section key="why" id="why" className="section why"><div className="wrap">
        <Reveal><h2>{t.whyTitle}</h2><p className="lead">{t.whyLead}</p></Reveal>
        <div className="whygrid">{t.why.map((w, i) => (<Reveal key={w.t} className="whycard" delay={(i % 4) * 90}><h3>{w.t}</h3><p>{w.d}</p></Reveal>))}</div>
      </div></section>),
    maintenance: (
      <section key="maintenance" id="maintenance" className="section maint"><div className="wrap">
        <Reveal><h2>{t.mainTitle}</h2><p className="lead">{t.mainLead}</p></Reveal>
        <div className="plans mini">{plans.map((p, i) => (<Reveal as="article" key={p.id} className={`plan ${p.highlight ? 'hl' : ''}`} delay={i * 100}>{p.highlight && <span className="ribbon">{t.featured}</span>}
          <h3>{en ? p.name_en || p.name_ar : p.name_ar}</h3><p className="aud">{en ? p.audience_en || p.audience_ar : p.audience_ar}</p></Reveal>))}</div>
        <div className="acts2"><Link className="btn" href="/maintenance">{t.viewPlans}</Link><Link className="btn ghost-d" href="/maintenance#contract-form">{t.requestContract}</Link></div>
      </div></section>),
    videos: videos.length > 0 ? (
      <section key="videos" id="videos" className="section videos"><div className="wrap"><Reveal><h2>{t.videosTitle}</h2><p className="lead">{t.videosLead}</p></Reveal><VideoShowcase videos={videos} lang={lang} t={t} /></div></section>) : null,
    testimonials: (
      <section key="testimonials" id="testimonials" className="section testi"><div className="wrap">
        <Reveal><h2>{t.testiTitle}</h2><p className="lead">{t.testiLead}</p></Reveal>
        {testimonials.length === 0 ? (<Reveal className="empty"><p>{t.testiEmpty}</p><a className="btn" href={company.whatsappUrl} target="_blank" rel="noopener">{t.testiBtn}</a></Reveal>)
          : (<div className="tgrid">{testimonials.map((x, i) => (<Reveal as="figure" key={x.id} className="tcard" delay={(i % 3) * 90}><blockquote>{en ? x.text_en || x.text_ar : x.text_ar || x.text_en}</blockquote>
            <figcaption><b>{x.name}</b>{(en ? x.subtitle_en || x.subtitle_ar : x.subtitle_ar) && <span>{en ? x.subtitle_en || x.subtitle_ar : x.subtitle_ar}</span>}</figcaption></Reveal>))}</div>)}
      </div></section>),
    faq: (
      <section key="faq" id="faq" className="section faq"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
        <div className="wrap faqwrap"><Reveal><h2>{t.faqTitle}</h2><p className="lead">{t.faqLead}</p></Reveal>
          <div className="faqlist">{faqList.map(([q, a], i) => (<Reveal as="div" key={q} delay={(i % 4) * 60}><details className="faqitem"><summary>{q}</summary><div className="faqa"><p>{a}</p></div></details></Reveal>))}</div></div></section>),
    cta: (
      <section key="cta" className="ctaband"><Reveal className="wrap ctain"><div><h2>{t.ctaTitle}</h2><p>{t.ctaText}</p></div>
        <div className="acts2"><Link className="btn" href="/request">{t.navx.request}</Link><a className="btn ghost" href={company.whatsappUrl} target="_blank" rel="noopener">{t.whatsappNow}</a></div></Reveal></section>),
    contact: (
      <section key="contact" id="contact" className="section contact"><div className="wrap split">
        <Reveal className="info"><h2>{t.contactTitle}</h2><p className="lead">{t.contactLead}</p>
          <div className="acts2" style={{ margin: '18px 0' }}><a className="btn dark" href={company.telUrl}>{t.callNow}</a><a className="btn wa-btn" href={company.whatsappUrl} target="_blank" rel="noopener">{t.whatsappNow}</a></div>
          <p><b>{t.phoneLabel}:</b> <a href={company.telUrl} dir="ltr">{company.phoneLocal}</a></p>
          <p><b>{t.whatsappLabel}:</b> <a href={company.whatsappUrl} target="_blank" rel="noopener" dir="ltr">{company.phoneLocal}</a></p>
          <p><b>{t.cityLabel}:</b> {city}</p><p><b>{t.countryLabel}:</b> {country}</p>
          <p style={{ marginTop: 16 }}><Link className="btn" href="/request#company">{t.hero2.companyBtn}</Link></p></Reveal>
        <Reveal id="quote" className="quotebox" delay={120}><h2>{t.quoteTitle}</h2><QuoteForm services={quoteServices} lang={lang} t={t} /></Reveal>
      </div></section>)
  };

  return (
    <>
      <section id="home" className="hero">
        {settings.hero && <img className="bg" src={settings.hero} alt="" />}
        <div className="wrap herogrid">
          <div className="herotext">
            <span className="eyebrow">{company.nameAr} · {company.nameEn}</span>
            <h1>{c('home.hero.title', lang)}</h1>
            <p>{c('home.hero.desc', lang)}</p>
            <div className="row">
              <Link className="btn" href="/portfolio">{t.hero2.cta1}</Link>
              <Link className="btn ghost" href="/contact">{t.hero2.cta2}</Link>
              <a className="btn ghost" href={wa('individual')} target="_blank" rel="noopener">{t.hero2.cta3}</a>
              <Link className="btn dark" href="/request#company">{t.hero2.cta4}</Link>
            </div>
            <ul className="chips2">{t.chips.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
          <img className="herologo" src={company.logoPath} alt={en ? company.nameEn : company.nameAr} />
        </div>
        {!settings.hero && <span className="badge">{t.illustrative}</span>}
      </section>
      {sections.filter((s) => s.visible).map((s) => N[s.key] || null)}
    </>
  );
}
