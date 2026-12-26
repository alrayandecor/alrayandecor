export const runtime = 'edge';

import { company } from '@/config/company';
import servicesData from '@/config/services.data.json';
const PAGES = ['about', 'services', 'projects-contracting', 'capabilities', 'portfolio', 'industries', 'quality', 'partners', 'profile', 'request', 'contact', 'maintenance'];
export default function sitemap() {
  const base = company.siteUrl.replace(/\/$/, '');
  return [{ url: base, changeFrequency: 'weekly', priority: 1 },
    ...PAGES.map((p) => ({ url: `${base}/${p}`, changeFrequency: 'weekly', priority: 0.8 })),
    { url: `${base}/privacy`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${base}/terms`, changeFrequency: 'yearly', priority: 0.3 },
    ...servicesData.map((s) => ({ url: `${base}/services/${s.slug}`, changeFrequency: 'weekly', priority: 0.8 }))];
}
