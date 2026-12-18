export const runtime = 'edge';

import { company } from '@/config/company';
export default function manifest() {
  return {
    name: company.nameAr, short_name: 'الريان', description: company.seo.ar.description,
    start_url: '/', display: 'standalone', lang: 'ar', dir: 'rtl',
    background_color: '#FBF6EC', theme_color: '#2E1B0E',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  };
}
