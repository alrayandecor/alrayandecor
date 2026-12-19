import { company } from '@/config/company';
import { WaIcon, PhoneIcon } from './Icons';
import WheelFab from './WheelFab';
// الترتيب من الأعلى: واتساب، الاتصال، عجلة الحظ. ثابتة في كل صفحات الموقع.
export default function FloatingContact({ t, lang }) {
  return (
    <div className="float">
      <a className="wa" href={company.whatsappUrl} target="_blank" rel="noopener" aria-label={t.whatsapp}><WaIcon /></a>
      <a className="tel" href={company.telUrl} aria-label={t.call}><PhoneIcon /></a>
      <WheelFab lang={lang} t={t} />
    </div>
  );
}
