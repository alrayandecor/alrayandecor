export const runtime = 'edge';

import { company } from '@/config/company';
import servicesData from '@/config/services.data.json';
export default function sitemap() {
  const base = company.siteUrl.replace(/\/$/, '');
  return [{ url: base, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/maintenance`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/privacy`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${base}/terms`, changeFrequency: 'yearly', priority: 0.3 },
    ...servicesData.map((s) => ({ url: `${base}/services/${s.slug}`, changeFrequency: 'weekly', priority: 0.8 }))];
}
