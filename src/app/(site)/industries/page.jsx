export const runtime = 'edge';

import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { getContent } from '@/lib/data';
import { seo } from '@/lib/seo';
import PageHero from '@/components/PageHero';
import CtaBand from '@/components/CtaBand';
import Reveal from '@/components/Reveal';

export const dynamic = 'force-dynamic';
export async function generateMetadata() { return seo('industries', getLang(), '/industries'); }

export default async function Industries() {
  const lang = getLang(); const t = messages[lang]; const c = await getContent();
  const list = c.lines('ind.list', lang).map((l) => { const i = l.indexOf('::'); return i > -1 ? [l.slice(0, i), l.slice(i + 2)] : [l, '']; });
  return (
    <>
      <PageHero title={t.navx.industries} lead={t.pg.indLead} />
      <section className="section">
        <div className="wrap svcgrid">
          {list.map(([name, desc], i) => { const img = c.image(`ind.img.${i}`); return (
            <Reveal as="article" key={name} className="svccard" delay={(i % 3) * 90}>
              <div className="svcimg">{img ? <img src={img} alt={name} loading="lazy" /> : <span className="badge">{t.illustrative}</span>}</div>
              <div className="svcbody"><h3>{name}</h3><p>{desc}</p></div>
            </Reveal>); })}
        </div>
      </section>
      <CtaBand t={t} />
    </>
  );
}
