export const runtime = 'edge';

import './globals.css';
import ImgFallback from '@/components/ImgFallback';
import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';

export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#2E1B0E' };

export default function RootLayout({ children }) {
  const lang = getLang();
  return (
    <html lang={lang} dir={messages[lang].dir} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: "(function(){var d=document.documentElement;d.classList.add('js');try{d.dataset.theme=localStorage.getItem('theme')==='dark'?'dark':'light'}catch(e){d.dataset.theme='light'}})()" }} /></head>
      <body>{children}<ImgFallback /></body>
    </html>
  );
}
