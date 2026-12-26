export const runtime = 'edge';

import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { getContent } from '@/lib/data';
import { seo } from '@/lib/seo';
import PageHero from '@/components/PageHero';
import CtaBand from '@/components/CtaBand';
import Reveal from '@/components/Reveal';

export const dynamic = 'force-dynamic';
export async function generateMetadata() { return seo('about', getLang(), '/about'); }

export default async function About() {
  const lang = getLang(); const t = messages[lang]; const c = await getContent();
  return (
    <>
      <PageHero title={t.navx.about} lead={t.pg.aboutLead} />
      <section className="section">
        <div className="wrap prose">
          <Reveal><h2>{t.pg.companyIntro}</h2>{c.paras('about.company', lang).map((p) => <p key={p}>{p}</p>)}</Reveal>
        </div>
      </section>
      <section className="section about" style={{ paddingTop: 70 }}>
        <div className="wrap vm">
          <Reveal className="vmcard"><h3>{t.pg.vision}</h3><p>{c('about.vision', lang)}</p></Reveal>
          <Reveal className="vmcard" delay={100}><h3>{t.pg.mission}</h3><p>{c('about.mission', lang)}</p></Reveal>
        </div>
      </section>
      <section className="section why">
        <div className="wrap">
          <Reveal><h2>{t.pg.values}</h2></Reveal>
          <div className="valgrid">{c.lines('about.values', lang).map((v, i) => <Reveal key={v} className="whycard" delay={(i % 4) * 80}><h3>{v}</h3></Reveal>)}</div>
        </div>
      </section>
      <section className="section">
        <div className="wrap prose"><Reveal><h2>{t.pg.experience}</h2><p>{c('about.experience', lang)}</p></Reveal></div>
      </section>
      <CtaBand t={t} />
    </>
  );
}
