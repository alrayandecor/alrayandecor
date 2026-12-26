export const runtime = 'edge';

import Link from 'next/link';
import { company } from '@/config/company';
import { CONTRACT_STATUSES, PROJECT_TYPES, lab } from '@/config/taxonomy';
import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { getContent, getPartnersData } from '@/lib/data';
import { seo } from '@/lib/seo';
import PageHero from '@/components/PageHero';
import CtaBand from '@/components/CtaBand';
import Reveal from '@/components/Reveal';
import ProjectImages from '@/components/ProjectImages';
import VideoBlock from '@/components/VideoBlock';

export const dynamic = 'force-dynamic';
export async function generateMetadata() { return seo('partners', getLang(), '/partners'); }

export default async function Partners() {
  const lang = getLang(); const t = messages[lang]; const en = lang === 'en';
  const [c, { partners, projects }] = await Promise.all([getContent(), getPartnersData()]);
  const nm = (x, b) => (en ? x[`${b}_en`] || x[`${b}_ar`] : x[`${b}_ar`] || x[`${b}_en`]);
  const groups = [['contracted', t.pg.contracted], ['ongoing', t.pg.ongoing], ['completed', t.pg.completed]];
  const empty = partners.length === 0 && projects.length === 0;
  return (
    <>
      <PageHero title={c('partners.title', lang)} lead={c('partners.goal', lang)} eyebrow={t.navx.partners} />
      {empty && <section className="section"><div className="wrap"><Reveal className="empty"><p>{c('partners.empty', lang)}</p>
        <div className="acts2"><Link className="btn" href="/request#company">{t.contactForCoop}</Link><a className="btn dark" href={company.whatsappUrl} target="_blank" rel="noopener">{t.whatsappNow}</a></div></Reveal></div></section>}
      {partners.length > 0 && (
        <section className="section"><div className="wrap"><Reveal><h2>{t.pg.partnersTitle}</h2></Reveal>
          <div className="logogrid">{partners.map((p, i) => (
            <Reveal as="article" key={p.id} className="logocard" delay={(i % 4) * 70}>
              {p.logo ? <img src={p.logo} alt={nm(p, 'name')} loading="lazy" /> : <b>{nm(p, 'name')}</b>}
              <h3>{nm(p, 'name')}</h3>{nm(p, 'description') && <p>{nm(p, 'description')}</p>}
              {p.website && /^https?:\/\//.test(p.website) && <a href={p.website} target="_blank" rel="noopener noreferrer nofollow" className="more">{t.pg.visitSite} ›</a>}
            </Reveal>))}</div></div></section>)}
      {groups.map(([st, title]) => { const list = projects.filter((p) => p.status === st); if (!list.length) return null; return (
        <section key={st} className={`section ${st === 'ongoing' ? 'why' : ''}`}><div className="wrap"><Reveal><h2>{title}</h2></Reveal>
          <div className="cpgrid">{list.map((p) => (
            <Reveal as="article" key={p.id} className="cpcard">
              <div className="cphead"><h3>{nm(p, 'name')}</h3><span className={`stbadge ${p.status}`}>{lab(CONTRACT_STATUSES, p.status, lang)}</span></div>
              <dl>
                {p.client_name && <><dt>{t.pg.client}</dt><dd>{p.client_name}</dd></>}
                {p.city && <><dt>{t.pg.city}</dt><dd>{p.city}</dd></>}
                <dt>{t.pg.projectType}</dt><dd>{lab(PROJECT_TYPES, p.project_type, lang)}</dd>
                {nm(p, 'scope') && <><dt>{t.pg.scope}</dt><dd>{nm(p, 'scope')}</dd></>}
                {p.start_date && <><dt>{t.pg.startDate}</dt><dd dir="ltr">{p.start_date}</dd></>}
              </dl>
              {nm(p, 'description') && <p>{nm(p, 'description')}</p>}
              {p.images.length > 0 && <ProjectImages images={p.images} title={nm(p, 'name')} lang={lang} t={t} />}
              {p.video && <VideoBlock video={p.video} title={nm(p, 'name')} t={t} />}
            </Reveal>))}</div></div></section>); })}
      <CtaBand t={t} />
    </>
  );
}
