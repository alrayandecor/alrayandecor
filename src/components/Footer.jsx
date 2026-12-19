import Link from 'next/link';
import { company } from '@/config/company';
const keys = ['home', 'about', 'services', 'gallery', 'why', 'maintenance', 'contact', 'quote'];
const href = (k) => (k === 'maintenance' ? '/maintenance' : `/#${k}`);
export default function Footer({ lang, t, services, social, email }) {
  const socials = Object.entries(social || {}).filter(([, v]) => v);
  const mail = email || company.email;
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="fgrid">
          <div>
            <img src={company.logoPath} alt={company.nameAr} />
            <h4>{company.nameAr}</h4><div>{company.nameEn}</div>
            <p>{t.footerDesc}</p>
          </div>
          <div><h4>{t.quickLinks}</h4>{keys.map((k) => <a key={k} href={href(k)}>{t.nav[k]}</a>)}</div>
          <div><h4>{t.servicesLinks}</h4>{services.map((s) => <Link key={s.slug} href={`/services/${s.slug}`}>{lang === 'en' ? s.title_en : s.title_ar}</Link>)}</div>
          <div><h4>{t.contactCol}</h4>
            <a href={company.telUrl} dir="ltr" style={{ textAlign: 'start' }}>{company.phoneLocal}</a>
            <a href={company.whatsappUrl} target="_blank" rel="noopener">{t.whatsappNow}</a>
            {mail && <a href={`mailto:${mail}`}>{mail}</a>}
            {socials.map(([k, v]) => <a key={k} href={v} target="_blank" rel="noopener">{k}</a>)}
          </div>
        </div>
        <div className="legallinks"><Link href="/privacy">{t.legalLinks.privacy}</Link><Link href="/terms">{t.legalLinks.terms}</Link></div>
        <div className="copy">© {new Date().getFullYear()} {lang === 'en' ? company.nameEn : company.nameAr}. {t.rights}.</div>
      </div>
    </footer>
  );
}
