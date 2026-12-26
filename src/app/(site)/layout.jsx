export const runtime = 'edge';

import { company } from '@/config/company';
import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { getServices, getSettings } from '@/lib/data';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FloatingContact from '@/components/FloatingContact';
import Analytics from '@/components/Analytics';
import PwaRegister from '@/components/PwaRegister';
import BackToTop from '@/components/BackToTop';
import Tracker from '@/components/Tracker';

export async function generateMetadata() {
  const lang = getLang(); const s = company.seo[lang];
  return {
    metadataBase: new URL(company.siteUrl),
    title: { default: s.title, template: `%s | ${lang === 'en' ? company.nameEn : company.nameAr}` },
    description: s.description, keywords: s.keywords,
    alternates: { canonical: '/' },
    openGraph: { title: s.title, description: s.description, type: 'website', locale: lang === 'en' ? 'en_US' : 'ar_SA', images: [{ url: '/og-image.png', width: 1200, height: 630, alt: company.nameEn }], siteName: company.nameEn },
    twitter: { card: 'summary_large_image', title: s.title, description: s.description, images: ['/og-image.png'] },
    icons: { icon: [{ url: '/icon.png', type: 'image/png' }, { url: '/favicon.ico' }], apple: '/apple-icon.png' },
    appleWebApp: { capable: true, title: 'الريان', statusBarStyle: 'default' }
  };
}

export default async function SiteLayout({ children }) {
  const lang = getLang(); const t = messages[lang];
  const [{ services }, settings] = await Promise.all([getServices(), getSettings()]);
  // بيانات منظمة: فقط معلومات مؤكدة من إعدادات الشركة (بدون تقييمات أو عناوين مخترعة).
  // رسائل واتساب حسب نوع الزائر (قابلة للتعديل من لوحة التحكم: إعدادات الشركة)
  const wa = (k) => `${company.whatsappUrl}?text=${encodeURIComponent((lang === 'en' ? settings.texts[`wa_${k}_en`] : settings.texts[`wa_${k}_ar`]) || t.waMsg[k])}`;
  const waLinks = { individual: wa('individual'), company: wa('company') };
  const ld = {
    '@context': 'https://schema.org', '@type': ['LocalBusiness', 'HomeAndConstructionBusiness'],
    name: company.nameEn, alternateName: company.nameAr, url: company.siteUrl, telephone: company.phoneIntl,
    logo: `${company.siteUrl}${company.logoPath}`, image: `${company.siteUrl}${company.logoPath}`,
    address: { '@type': 'PostalAddress', addressLocality: company.city.en, addressCountry: 'SA' },
    areaServed: [{ '@type': 'City', name: company.city.en }, { '@type': 'Country', name: 'Saudi Arabia' }],
    knowsLanguage: ['ar', 'en'],
    sameAs: Object.values({ ...company.social, ...settings.social }).filter(Boolean),
    hasOfferCatalog: { '@type': 'OfferCatalog', name: company.nameEn, itemListElement: services.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.title_en, url: `${company.siteUrl}/services/${s.slug}` } })) }
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <Header lang={lang} t={t} />
      <main>{children}</main>
      <Footer lang={lang} t={t} services={services} social={{ ...company.social, ...settings.social }} email={settings.email} />
      <FloatingContact t={t} lang={lang} waLinks={waLinks} />
      <Tracker lang={lang} />
      <BackToTop t={t} />
      <PwaRegister />
      <Analytics gaId={settings.texts.ga_id} pixelId={settings.texts.pixel_id} />
    </>
  );
}
