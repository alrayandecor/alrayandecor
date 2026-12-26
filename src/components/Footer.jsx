import Link from 'next/link';
import { company } from '@/config/company';
import { NAV_HREF } from '@/config/nav';

export default function Footer({ lang, t, services, social, email }) {
  const socials = Object.entries(social || {}).filter(([, v]) => v);
  const mail = email || company.email; const L = (k) => <Link key={k} href={NAV_HREF[k]}>{t.navx[k]}</Link>;
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="fgrid">
          <div>
            <img src={company.logoPath} alt={company.nameAr} />
            <h4>{company.nameAr}</h4><div>{company.nameEn}</div>
            <p>{t.footerDesc}</p>
          </div>
          <div><h4>{t.footerBlocks.company}</h4>{['home', 'about', 'capabilities', 'industries', 'quality', 'partners', 'profile'].map(L)}</div>
          <div><h4>{t.servicesLinks}</h4>{services.map((s) => <Link key={s.slug} href={`/services/${s.slug}`}>{lang === 'en' ? s.title_en : s.title_ar}</Link>)}
            <h4 style={{ marginTop: 14 }}>{t.footerBlocks.solutions}</h4>{['projects', 'portfolio'].map(L)}<Link href="/maintenance">{t.nav.maintenance}</Link></div>
          <div><h4>{t.contactCol}</h4>
            {['request', 'contact'].map(L)}
            <a href={company.telUrl} dir="ltr" style={{ textAlign: 'start' }}>{company.phoneLocal}</a>
            <a href={company.whatsappUrl} target="_blank" rel="noopener">{t.whatsappNow}</a>
            {mail && <a href={`mailto:${mail}`}>{mail}</a>}
            {socials.map(([k, v]) => <a key={k} href={v} target="_blank" rel="noopener">{k}</a>)}
            <p style={{ marginTop: 10 }}>{company.city[lang]}، {company.country[lang]}</p>
          </div>
        </div>
        <div className="legallinks"><Link href="/privacy">{t.legalLinks.privacy}</Link><Link href="/terms">{t.legalLinks.terms}</Link></div>
        <div className="copy">© {new Date().getFullYear()} {lang === 'en' ? company.nameEn : company.nameAr}. {t.rights}.</div>
      </div>
    </footer>
  );
}
