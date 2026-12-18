// مفاتيح الدول: السعودية افتراضية. يُدمج المفتاح مع الرقم عند الحفظ.
export const countries = [
  { cc: '+966', ar: 'السعودية', en: 'Saudi Arabia', min: 8, max: 9 },
  { cc: '+20', ar: 'مصر', en: 'Egypt', min: 9, max: 11 },
  { cc: '+971', ar: 'الإمارات', en: 'UAE', min: 8, max: 9 },
  { cc: '+965', ar: 'الكويت', en: 'Kuwait', min: 7, max: 8 },
  { cc: '+974', ar: 'قطر', en: 'Qatar', min: 7, max: 8 },
  { cc: '+973', ar: 'البحرين', en: 'Bahrain', min: 7, max: 8 },
  { cc: '+968', ar: 'عُمان', en: 'Oman', min: 7, max: 8 }
];
export const DEFAULT_CC = '+966';
// يحوّل (مفتاح + رقم محلي) إلى صيغة دولية موحدة: +966551234567. يُرجع null إن كان الرقم غير صالح.
export function normalizePhone(cc, local) {
  const c = countries.find((x) => x.cc === cc);
  if (!c) return null;
  let d = String(local || '').replace(/[\s\-()]/g, '').replace(/[٠-٩]/g, (x) => '٠١٢٣٤٥٦٧٨٩'.indexOf(x));
  if (!/^\d+$/.test(d)) return null;
  d = d.replace(/^0+/, ''); // 0551234567 -> 551234567
  if (d.startsWith(c.cc.slice(1))) d = d.slice(c.cc.length - 1); // إن كتب العميل المفتاح داخل الرقم
  if (d.length < c.min || d.length > c.max) return null;
  return c.cc + d;
}
