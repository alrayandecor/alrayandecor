export const runtime = 'edge';

import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { getServices } from '@/lib/data';
import { seo } from '@/lib/seo';
import PageHero from '@/components/PageHero';
import RequestTabs from '@/components/RequestTabs';

export const dynamic = 'force-dynamic';
export async function generateMetadata() { return seo('request', getLang(), '/request'); }

export default async function RequestPage() {
  const lang = getLang(); const t = messages[lang]; const { services } = await getServices();
  return (<><PageHero title={t.navx.request} lead={t.pg.requestLead} /><section className="section"><div className="wrap" style={{ maxWidth: 900 }}><RequestTabs services={services.map(({ slug, title_ar, title_en }) => ({ slug, title_ar, title_en }))} lang={lang} t={t} /></div></section></>);
}
