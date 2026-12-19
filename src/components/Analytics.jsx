import Script from 'next/script';
// أكواد التتبع من /admin/settings. نتحقق من صيغة المعرّف قبل وضعه في الصفحة لمنع حقن أكواد.
export default function Analytics({ gaId, pixelId }) {
  const ga = /^(G|GT)-[A-Z0-9]{6,14}$/.test(String(gaId || '').trim()) ? String(gaId).trim() : null;
  const px = /^\d{6,20}$/.test(String(pixelId || '').trim()) ? String(pixelId).trim() : null;
  return (
    <>
      {ga && <>
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
        <Script id="ga-init" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga}');`}</Script>
      </>}
      {px && <Script id="meta-pixel" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src='https://connect.facebook.net/en_US/fbevents.js';s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script');fbq('init','${px}');fbq('track','PageView');`}</Script>}
    </>
  );
}
