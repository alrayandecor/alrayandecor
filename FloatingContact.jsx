import { company } from '@/config/company';
import { WaIcon, PhoneIcon } from './Icons';
// واتساب في الأعلى والاتصال أسفله مباشرة. ثابتان في كل صفحات الموقع.
export default function FloatingContact({ t }) {
  return (
    <div className="float">
      <a className="wa" href={company.whatsappUrl} target="_blank" rel="noopener" aria-label={t.whatsapp}><WaIcon /></a>
      <a className="tel" href={company.telUrl} aria-label={t.call}><PhoneIcon /></a>
    </div>
  );
}
