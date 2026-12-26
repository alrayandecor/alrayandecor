export const runtime = 'edge';

import Link from 'next/link';
import { company } from '@/config/company';
import { FILE_KINDS, lab } from '@/config/taxonomy';
import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { getContent, getCompanyFiles, getSettings } from '@/lib/data';
import { seo } from '@/lib/seo';
import PageHero from '@/components/PageHero';
import CtaBand from '@/components/CtaBand';
import Reveal from '@/components/Reveal';

export const dynamic = 'force-dynamic';
export async function generateMetadata() { return seo('profile', getLang(), '/profile'); }

export default async function Profile() {
  const lang = getLang(); const t = messages[lang]; const en = lang === 'en';
  const [c, files, settings] = await Promise.all([getContent(), getCompanyFiles(), getSettings()]);
  const wa = `${company.whatsappUrl}?text=${encodeURIComponent((en ? settings.texts.wa_company_en : settings.texts.wa_company_ar) || t.waMsg.company)}`;
  const kb = (n) => (n ? `${Math.max(1, Math.round(n / 1024))} ${t.pg.sizeKb}` : '');
  return (
    <>
      <PageHero title={t.navx.profile} lead={c('profile.intro', lang)} />
      <section className="section">
        <div className="wrap two">
          <Reveal><h2>{t.pg.contentsTitle}</h2><ul className="checks">{c.lines('profile.contents', lang).map((x) => <li key={x}>{x}</li>)}</ul></Reveal>
          <Reveal delay={100}><h2>{t.pg.prequalTitle}</h2><ul className="checks">{c.lines('profile.prequal', lang).map((x) => <li key={x}>{x}</li>)}</ul></Reveal>
        </div>
      </section>
      <section className="section why">
        <div className="wrap">
          <Reveal><h2>{t.pg.filesTitle}</h2></Reveal>
          {files.length === 0 ? (
            <Reveal className="empty"><p>{c('profile.empty', lang)}</p>
              <div className="acts2"><a className="btn wa-btn" href={wa} target="_blank" rel="noopener">{t.pg.requestFile}</a><Link className="btn dark" href="/request#company">{t.requestProjectQuote}</Link></div></Reveal>
          ) : (
            <div className="filelist">{FILE_KINDS.map(([k]) => { const list = files.filter((f) => f.kind === k); if (!list.length) return null; return (
              <div key={k}><h3>{lab(FILE_KINDS, k, lang)}</h3>
                {list.map((f) => (
                  <article key={f.id} className="filecard">
                    <div><b>{en ? f.title_en || f.title_ar : f.title_ar || f.title_en}</b>
                      {(en ? f.description_en || f.description_ar : f.description_ar || f.description_en) && <p>{en ? f.description_en || f.description_ar : f.description_ar || f.description_en}</p>}
                      <small>{t.pg.lang}: {t.pg.langs[f.lang] || f.lang}{kb(f.size) ? ` · ${kb(f.size)}` : ''}</small></div>
                    <a className="btn" href={f.url} target="_blank" rel="noopener" download>{t.pg.download}</a>
                  </article>))}</div>); })}</div>)}
          <p className="legalnote">{c('profile.note', lang)}</p>
        </div>
      </section>
      <CtaBand t={t} waCompany={wa} />
    </>
  );
}
