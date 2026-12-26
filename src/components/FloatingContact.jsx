import { company } from '@/config/company';
import { PhoneIcon } from './Icons';
import WheelFab from './WheelFab';
import WaFab from './WaFab';
// الترتيب من الأعلى: واتساب (يختار الزائر فرد/شركة)، الاتصال، عجلة الحظ. ثابتة في كل صفحات الموقع.
export default function FloatingContact({ t, lang, waLinks }) {
  return (
    <div className="float">
      <WaFab t={t} links={waLinks} />
      <a className="tel" href={company.telUrl} aria-label={t.call}><PhoneIcon /></a>
      <WheelFab lang={lang} t={t} />
    </div>
  );
}
