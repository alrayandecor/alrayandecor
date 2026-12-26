// قوائم ثابتة مشتركة بين الموقع والـ API ولوحة التحكم.
export const PORTFOLIO_CATEGORIES = [
  ['kitchens', 'المطابخ', 'Kitchens'], ['bedrooms', 'غرف النوم', 'Bedrooms'], ['dressing', 'الدريسنج روم', 'Dressing Rooms'], ['doors', 'الأبواب', 'Doors'],
  ['home-furniture', 'الأثاث المنزلي', 'Home Furniture'], ['hotel-furniture', 'الأثاث الفندقي', 'Hotel Furniture'], ['tv-units', 'مكتبات الشاشة', 'TV Units'],
  ['wall-cladding', 'تجليد الحوائط', 'Wall Cladding'], ['wooden-decor', 'الديكورات الخشبية', 'Wooden Decor'], ['parquet', 'الباركيه والأرضيات', 'Parquet & Flooring'], ['projects-fitout', 'تجهيز المشاريع', 'Project Fit-out']
];
export const SECTORS = [['residential', 'سكني', 'Residential'], ['hotel', 'فندقي', 'Hotel'], ['commercial', 'تجاري', 'Commercial']];
export const PROJECT_TYPES = [['residential', 'سكني', 'Residential'], ['hotel', 'فندقي', 'Hotel'], ['commercial', 'تجاري', 'Commercial'], ['administrative', 'إداري', 'Administrative'], ['other', 'غير ذلك', 'Other']];
export const CONTRACT_STATUSES = [['contracted', 'متعاقد عليه', 'Contracted'], ['ongoing', 'قيد التنفيذ', 'Ongoing'], ['completed', 'مكتمل', 'Completed']];
export const COOPERATION_TYPES = [['supply', 'توريد', 'Supply'], ['manufacture_supply', 'تصنيع وتوريد', 'Manufacturing & supply'], ['supply_install', 'توريد وتركيب', 'Supply & installation'],
  ['full_execution', 'تنفيذ أعمال متكاملة', 'Integrated execution'], ['subcontractor', 'مقاول باطن', 'Subcontractor'], ['other', 'طلب آخر', 'Other request']];
export const FILE_KINDS = [['profile', 'ملف تعريفي', 'Company profile'], ['prequalification', 'تأهيل فني', 'Prequalification'], ['portfolio', 'معرض أعمال', 'Portfolio'], ['other', 'أخرى', 'Other']];
export const PREFERRED_CONTACT = [['whatsapp', 'واتساب', 'WhatsApp'], ['call', 'اتصال', 'Phone call'], ['email', 'بريد إلكتروني', 'Email']];
export const ROLES = [['owner', 'مالك (كل الصلاحيات)', 'Owner'], ['editor', 'محرر محتوى', 'Content editor'], ['sales', 'مبيعات وطلبات (CRM)', 'Sales / CRM']];
export const lab = (list, key, lang) => { const x = list.find((i) => i[0] === key); return x ? (lang === 'en' ? x[2] : x[1]) : key; };
