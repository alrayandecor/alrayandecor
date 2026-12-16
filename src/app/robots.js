export const runtime = 'edge';

import { company } from '@/config/company';
export default function robots() {
  const base = company.siteUrl.replace(/\/$/, '');
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api'] }], sitemap: `${base}/sitemap.xml` };
}
