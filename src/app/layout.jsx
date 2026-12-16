export const runtime = 'edge';

import './globals.css';
import { getLang } from '@/lib/lang';
import { messages } from '@/lib/messages';

export default function RootLayout({ children }) {
  const lang = getLang();
  return (
    <html lang={lang} dir={messages[lang].dir}>
      <head><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" /></head>
      <body>{children}</body>
    </html>
  );
}
