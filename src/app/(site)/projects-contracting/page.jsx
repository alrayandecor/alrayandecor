export const runtime = 'edge';

import Link from 'next/link';
import { company } from '@/config/company';
import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { getContent, getSettings } from '@/lib/data';
import { seo } from '@/lib/seo';
import PageHero from '@/components/PageHero';
import CtaBand from '@/components/CtaBand';
import Reveal from '@/components/Reveal';

export const dynamic = 'force-dynamic';
export async function generateMetadata() { return seo('projects', getLang(), '/projects-contracting'); }

export default async function ProjectsPage() {
  const lang = getLang(); const t = messages[lang]; const [c, settings] = await Promise.all([getContent(), getSettings()]);
  const wa = `${company.whatsappUrl}?text=${encodeURIComponent((lang === 'en' ? settings.texts.wa_company_en : settings.texts.wa_company_ar) || t.waMsg.company)}`;
  return (
    <>
      <PageHero title={c('projects.title', lang)} lead={t.pg.whoFor} eyebrow={t.navx.projects} />
      <section className="section">
        <div className="wrap prose">
          <Reveal>{c.paras('projects.desc', lang).map((p) => <p key={p}>{p}</p>)}
            <div className="acts2"><Link className="btn" href="/request#company">{t.hero2.companyBtn}</Link><a className="btn dark" href={wa} target="_blank" rel="noopener">{t.whatsappNow}</a></div></Reveal>
        </div>
      </section>
      <section className="section why">
        <div className="wrap"><Reveal><h2>{t.pg.projectsScope}</h2></Reveal>
          <ol className="scopegrid">{c.lines('projects.scope', lang).map((x, i) => <Reveal as="li" key={x} delay={(i % 4) * 70}><span>{i + 1}</span>{x}</Reveal>)}</ol></div>
      </section>
      <section className="section">
        <div className="wrap"><Reveal><h2>{t.pg.projectsExamples}</h2></Reveal>
          <ul className="checks">{c.lines('projects.examples', lang).map((x) => <li key={x}>{x}</li>)}</ul>
          <p className="legalnote">{c('projects.note', lang)}</p></div>
      </section>
      <section className="section maint">
        <div className="wrap"><Reveal><h2>{c('coop.title', lang)}</h2></Reveal>
          <ol className="coopgrid">{c.lines('coop.models', lang).map((x, i) => <Reveal as="li" key={x} delay={i * 70}><b>{i + 1}</b><span>{x}</span></Reveal>)}</ol>
          <p className="plannote">{c('coop.note', lang)}</p></div>
      </section>
      <CtaBand t={t} waCompany={wa} />
    </>
  );
}
