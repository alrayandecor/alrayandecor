export const runtime = 'edge';

import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { getContent } from '@/lib/data';
import { seo } from '@/lib/seo';
import PageHero from '@/components/PageHero';
import CtaBand from '@/components/CtaBand';
import Reveal from '@/components/Reveal';

export const dynamic = 'force-dynamic';
export async function generateMetadata() { return seo('capabilities', getLang(), '/capabilities'); }
// صيغة المحتوى: "العنوان|البند الأول" ثم بقية البنود في أسطر
const parse = (txt) => { const lines = txt.split('\n').map((x) => x.trim()).filter(Boolean); const first = lines.shift() || ''; const i = first.indexOf('|');
  return i > -1 ? { title: first.slice(0, i), items: [first.slice(i + 1), ...lines].filter(Boolean) } : { title: first, items: lines }; };

export default async function Capabilities() {
  const lang = getLang(); const t = messages[lang]; const c = await getContent();
  return (
    <>
      <PageHero title={t.navx.capabilities} lead={c('cap.intro', lang)} />
      <section className="section">
        <div className="wrap capgrid">
          {[1, 2, 3, 4, 5, 6, 7].map((n) => { const s = parse(c(`cap.s${n}`, lang)); return (
            <Reveal as="article" key={n} className="capcard" delay={(n % 3) * 80}>
              <span className="capnum" aria-hidden="true">{n}</span><h3>{s.title}</h3>
              <ul>{s.items.map((x) => <li key={x}>{x}</li>)}</ul>
            </Reveal>); })}
        </div>
      </section>
      <section className="section about" style={{ paddingTop: 70, paddingBottom: 70 }}>
        <div className="wrap prose"><Reveal><p className="closing">{c('cap.closing', lang)}</p></Reveal></div>
      </section>
      <CtaBand t={t} />
    </>
  );
}
