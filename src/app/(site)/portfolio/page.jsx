export const runtime = 'edge';

import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';
import { getPublishedProjects } from '@/lib/data';
import { seo } from '@/lib/seo';
import PageHero from '@/components/PageHero';
import CtaBand from '@/components/CtaBand';
import PortfolioView from '@/components/PortfolioView';

export const dynamic = 'force-dynamic';
export async function generateMetadata() { return seo('portfolio', getLang(), '/portfolio'); }

export default async function Portfolio() {
  const lang = getLang(); const t = messages[lang]; const { projects } = await getPublishedProjects();
  return (<><PageHero title={t.navx.portfolio} lead={t.pg.portfolioLead} /><section className="section"><div className="wrap"><PortfolioView projects={projects} lang={lang} t={t} /></div></section><CtaBand t={t} /></>);
}
