export const runtime = 'edge';

import Link from 'next/link';
import { company } from '@/config/company';
import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { getSettings } from '@/lib/data';
import { seo } from '@/lib/seo';
import PageHero from '@/components/PageHero';
import Reveal from '@/components/Reveal';

export const dynamic = 'force-dynamic';
export async function generateMetadata() { return seo('contact', getLang(), '/contact'); }

export default async function Contact() {
  const lang = getLang(); const t = messages[lang]; const en = lang === 'en'; const settings = await getSettings();
  const wa = (k) => `${company.whatsappUrl}?text=${encodeURIComponent((en ? settings.texts[`wa_${k}_en`] : settings.texts[`wa_${k}_ar`]) || t.waMsg[k])}`;
  const mail = settings.email || company.email;
  return (
    <>
      <PageHero title={t.navx.contact} lead={t.pg.contactLead} />
      <section className="section">
        <div className="wrap two">
          <Reveal className="info">
            <h2>{company.nameAr}</h2><p dir="ltr" style={{ margin: 0 }}><b>{company.nameEn}</b></p>
            <p><b>{t.phoneLabel}:</b> <a href={company.telUrl} dir="ltr">{company.phoneLocal}</a></p>
            <p><b>{t.whatsappLabel}:</b> <a href={company.whatsappUrl} target="_blank" rel="noopener" dir="ltr">{company.phoneLocal}</a></p>
            {mail && <p><b>Email:</b> <a href={`mailto:${mail}`} dir="ltr">{mail}</a></p>}
            <p><b>{t.cityLabel}:</b> {company.city[lang]}</p><p><b>{t.countryLabel}:</b> {company.country[lang]}</p>
            <div className="acts2" style={{ marginTop: 16 }}><a className="btn dark" href={company.telUrl}>{t.callNow}</a></div>
          </Reveal>
          <Reveal className="quotebox" delay={100}>
            <h3>{t.pg.waChoose}</h3>
            <div style={{ display: 'grid', gap: 12 }}>
              <a className="btn wa-btn" href={wa('individual')} target="_blank" rel="noopener">{t.pg.waInd}</a>
              <a className="btn wa-btn" href={wa('company')} target="_blank" rel="noopener">{t.pg.waCo}</a>
              <Link className="btn" href="/request">{t.navx.request}</Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
