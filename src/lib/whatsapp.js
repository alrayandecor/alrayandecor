// يبني رابط واتساب برسالة جاهزة. فتح الرابط لا يرسل شيئًا: العميل هو من يضغط «إرسال» داخل واتساب.
export function buildWhatsappUrl({ base, number, name, phone, city, service, details, discount, fileCount, adminLink }) {
  const max = 350;
  const d = details.length > max ? details.slice(0, max) + '… (التفاصيل كاملة في لوحة التحكم)' : details;
  const lines = [
    'طلب عرض سعر جديد',
    `رقم الطلب: ${number}`,
    `الاسم: ${name}`,
    `الهاتف: ${phone}`,
    `المدينة: ${city}`,
    `الخدمة: ${service}`,
    `التفاصيل: ${d}`
  ];
  if (discount) lines.push(`كود الخصم: ${discount}`);
  if (fileCount > 0) {
    lines.push(`مرفقات: يوجد ${fileCount} صورة/ملف مرجعي مرفق بالطلب، وتُعرض في لوحة التحكم (رابط خاص بالمدير فقط):`);
    lines.push(adminLink);
  }
  return `${base}?text=${encodeURIComponent(lines.join('\n'))}`;
}
