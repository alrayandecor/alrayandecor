export const runtime = 'edge';

import { company } from '@/config/company';
import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { getServices, getSettings } from '@/lib/data';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FloatingContact from '@/components/FloatingContact';

export async function generateMetadata() {
  const lang = getLang(); const s = company.seo[lang];
  return {
    metadataBase: new URL(company.siteUrl),
    title: { default: s.title, template: `%s | ${lang === 'en' ? company.nameEn : company.nameAr}` },
    description: s.description, keywords: s.keywords,
    alternates: { canonical: '/' },
    openGraph: { title: s.title, description: s.description, type: 'website', locale: lang === 'en' ? 'en_US' : 'ar_SA', images: [company.logoPath], siteName: company.nameEn }
  };
}

export default async function SiteLayout({ children }) {
  const lang = getLang(); const t = messages[lang];
  const [{ services }, settings] = await Promise.all([getServices(), getSettings()]);
  // بيانات منظمة: فقط معلومات مؤكدة من إعدادات الشركة (بدون تقييمات أو عناوين مخترعة).
  const ld = {
    '@context': 'https://schema.org', '@type': 'HomeAndConstructionBusiness',
    name: company.nameEn, alternateName: company.nameAr, url: company.siteUrl, telephone: company.phoneIntl,
    logo: `${company.siteUrl}${company.logoPath}`, image: `${company.siteUrl}${company.logoPath}`,
    address: { '@type': 'PostalAddress', addressLocality: company.city.en, addressCountry: 'SA' }
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <Header lang={lang} t={t} />
      <main>{children}</main>
      <Footer lang={lang} t={t} services={services} social={{ ...company.social, ...settings.social }} email={settings.email} />
      <FloatingContact t={t} />
    </>
  );
}
