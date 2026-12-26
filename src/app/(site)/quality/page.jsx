export const runtime = 'edge';

import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { getContent } from '@/lib/data';
import { seo } from '@/lib/seo';
import PageHero from '@/components/PageHero';
import CtaBand from '@/components/CtaBand';
import Reveal from '@/components/Reveal';

export const dynamic = 'force-dynamic';
export async function generateMetadata() { return seo('quality', getLang(), '/quality'); }

export default async function Quality() {
  const lang = getLang(); const t = messages[lang]; const c = await getContent();
  return (
    <>
      <PageHero title={t.navx.quality} lead={t.pg.qualityLead} />
      <section className="section">
        <div className="wrap">
          <Reveal><h2>{t.pg.stagesTitle}</h2></Reveal>
          <ol className="timeline">{c.lines('q.stages', lang).map((x, i) => <Reveal as="li" key={x} delay={(i % 3) * 60}><span className="tl-n">{i + 1}</span><span className="tl-t">{x}</span></Reveal>)}</ol>
        </div>
      </section>
      <section className="section why">
        <div className="wrap">
          <Reveal><h2>{t.pg.qualityTitle}</h2></Reveal>
          <ul className="checks">{c.lines('q.checks', lang).map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      </section>
      <section className="section">
        <div className="wrap prose"><Reveal><h2>{t.pg.pmTitle}</h2><p>{c('q.pm', lang)}</p></Reveal></div>
      </section>
      <CtaBand t={t} />
    </>
  );
}
