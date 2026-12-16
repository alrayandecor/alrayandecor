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
  social: { instagram: '', facebook: '', tiktok: '', snapchat: '', x: '' },
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  seo: {
    ar: {
      title: 'الريان للأثاث والديكور | نجارة وتفصيل أثاث في المدينة المنورة',
      description: 'الريان للأثاث والديكور في المدينة المنورة: خبرة تتجاوز 15 عامًا في النجارة وتفصيل الأثاث والديكورات والتشطيبات الخشبية.',
      keywords: ['نجارة المدينة المنورة', 'تفصيل أثاث', 'مطابخ', 'غرف نوم', 'دريسنج روم', 'أبواب خشبية', 'ديكورات', 'باركيه']
    },
    en: {
      title: 'AL RAYAN Furniture & Decor | Custom Carpentry in Madinah',
      description: 'AL RAYAN Furniture & Decor in Madinah: over 15 years of experience in carpentry, custom furniture, decor and wood finishing.',
      keywords: ['carpentry Madinah', 'custom furniture', 'kitchens', 'bedrooms', 'dressing rooms', 'wooden doors', 'decor', 'parquet']
    }
  }
};
