// مدن السعودية لقائمة المدينة في نموذج طلب السعر. القيمة المحفوظة هي الاسم العربي.
export const cities = [
  ['المدينة المنورة', 'Madinah'], ['الرياض', 'Riyadh'], ['جدة', 'Jeddah'], ['مكة المكرمة', 'Makkah'], ['الدمام', 'Dammam'], ['الخبر', 'Khobar'],
  ['ينبع', 'Yanbu'], ['تبوك', 'Tabuk'], ['القصيم (بريدة)', 'Qassim (Buraydah)'], ['الطائف', 'Taif'], ['أبها', 'Abha'],
  ['الظهران', 'Dhahran'], ['الجبيل', 'Jubail'], ['الأحساء', 'Al-Ahsa'], ['القطيف', 'Qatif'], ['حائل', 'Hail'], ['جازان', 'Jazan'], ['نجران', 'Najran'],
  ['خميس مشيط', 'Khamis Mushait'], ['الباحة', 'Al-Baha'], ['الخرج', 'Al-Kharj'], ['العلا', 'AlUla'], ['عرعر', 'Arar'], ['سكاكا', 'Sakaka'], ['المهد', 'Al-Mahd'], ['العيص', 'Al-Ais']
];
export const DEFAULT_CITY = 'المدينة المنورة';
export const cityNamesAr = cities.map((c) => c[0]);
