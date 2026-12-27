// ملف الإعدادات المركزي: أي تعديل هنا ينعكس على الموقع والأزرار والفوتر وبيانات SEO.
export const company = {
  nameAr: 'الريان للأثاث والديكور',
  nameEn: 'AL RAYAN Furniture & Decor',
  phoneLocal: '0551051727',
  phoneIntl: '+966551051727',
  whatsappUrl: 'https://wa.me/966551051727',
  telUrl: 'tel:+966551051727',
  email: '', // أضيفي البريد عند توفره
  city: { ar: 'المدينة المنورة', en: 'Madinah' },
  country: { ar: 'المملكة العربية السعودية', en: 'Saudi Arabia' },
  yearsExperience: 15,
  logoPath: '/logo.png',
  social: { instagram: '', facebook: '', tiktok: 'https://www.tiktok.com/@alrayan_decor', snapchat: '', x: '' },
  siteUrl: /localhost|^$/.test(process.env.NEXT_PUBLIC_SITE_URL || '') ? 'https://alrayandecor.pages.dev' : process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, ''),
  seo: {
    ar: {
      title: 'الريان للأثاث والديكور | تفصيل أثاث ومطابخ وغرف نوم ونجارة في المدينة المنورة',
      description: 'الريان للأثاث والديكور في المدينة المنورة: تفصيل مطابخ وغرف نوم ودريسنج روم وأبواب خشبية وديكورات وباركيه، وتصميم 3D قبل التصنيع، بخبرة تتجاوز 15 عامًا. اطلب عرض سعرك الآن.',
      keywords: ['نجارة المدينة المنورة', 'تفصيل أثاث المدينة المنورة', 'مطابخ المدينة المنورة', 'غرف نوم', 'دريسنج روم', 'أبواب خشبية', 'ديكورات تجليد حوائط', 'باركيه', 'تصميم داخلي 3D', 'صيانة وضمان أثاث', 'الريان للأثاث والديكور']
    },
    en: {
      title: 'AL RAYAN Furniture & Decor | Custom Furniture, Kitchens & Carpentry in Madinah',
      description: 'AL RAYAN Furniture & Decor in Madinah, Saudi Arabia: custom kitchens, bedrooms, dressing rooms, wooden doors, decor and parquet, with 3D design before manufacturing, and over 15 years of experience. Request your quote.',
      keywords: ['carpentry Madinah', 'custom furniture Madinah', 'kitchens Madinah', 'bedrooms', 'dressing rooms', 'wooden doors', 'wall cladding decor', 'parquet flooring', '3D interior design', 'furniture maintenance and warranty', 'AL RAYAN Furniture & Decor']
    }
  }
};
