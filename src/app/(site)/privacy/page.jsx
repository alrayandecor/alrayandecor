export const runtime = 'edge';

import { company } from '@/config/company';
import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { legal } from '@/lib/legal';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const lang = getLang(); const d = legal.privacy[lang];
  const description = lang === 'en' ? `${d.title} of AL RAYAN Furniture & Decor, Madinah.` : `${d.title} لموقع الريان للأثاث والديكور في المدينة المنورة.`;
  return { title: d.title, description, alternates: { canonical: '/privacy' }, openGraph: { title: d.title, description, images: ['/og-image.png'] } };
}

export default function Page() {
  const lang = getLang(); const t = messages[lang]; const d = legal.privacy[lang];
  return (
    <>
      <section className="shero"><div className="wrap"><h1>{d.title}</h1><p>{t.updated}: {d.updated}</p></div></section>
      <section className="section legalpage">
        <div className="wrap legalwrap">
          {d.sections.map(([h, paras], i) => (
            <div key={h} className="legalsec"><h2>{i + 1}. {h}</h2>{paras.map((p) => <p key={p}>{p}</p>)}</div>
          ))}
          <p className="legalnote">{t.legalNote} <a href={company.telUrl} dir="ltr">{company.phoneLocal}</a></p>
        </div>
      </section>
    </>
  );
}
