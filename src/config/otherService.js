// خيار «خدمة أخرى»: صف في جدول services (is_other = true) يظهر في قوائم اختيار الخدمة في لوحة التحكم.
// لا يُعرض كصف خدمة في الصفحة الرئيسية. في نموذج الطلب يُستخدم خيار «أخرى» المدمج مع حقل نصي.
export const otherService = {
  slug: 'other', sort: 9, title_ar: 'خدمة أخرى', title_en: 'Other service', short_ar: 'أخرى', short_en: 'Other',
  summary_ar: 'مشاريع وأعمال أخرى حسب طلبك.', summary_en: 'Other projects and work made to your request.', items_ar: [], items_en: []
};
