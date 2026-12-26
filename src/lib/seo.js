import { company } from '@/config/company';
// عنوان ووصف SEO لكل صفحة (عربي/إنجليزي) مع كلمات المدينة المنورة والخدمات، بدون حشو.
const S = {
  about: ['من نحن | الريان للأثاث والديكور: نجارة وتشطيبات خشبية في المدينة المنورة', 'تعرّف على الريان للأثاث والديكور: خبرة تتجاوز 15 عامًا في السوق السعودي في الأثاث والنجارة والتشطيبات الخشبية للأفراد والمشاريع.',
    'About Us | AL RAYAN Furniture & Decor, Woodworks in Madinah', 'About AL RAYAN Furniture & Decor: over 15 years in the Saudi market in furniture, carpentry and wood finishing for individuals and projects.'],
  services: ['خدماتنا | تفصيل مطابخ وغرف نوم ودريسنج روم وأبواب خشبية في المدينة المنورة', 'تفصيل مطابخ، غرف نوم، دريسنج روم، أبواب خشبية، أثاث منزلي، مكتبات شاشة، تجليد حوائط وباركيه في المدينة المنورة.',
    'Our Services | Custom Kitchens, Bedrooms, Doors & Woodworks in Madinah', 'Custom kitchens, bedrooms, dressing rooms, wooden doors, furniture, TV units, wall cladding and parquet in Madinah.'],
  projects: ['حلول النجارة والتشطيبات الخشبية للمشاريع | تجهيز غرف فندقية وتوريد وتركيب أبواب', 'إدارة وتنفيذ وتوريد وتركيب أعمال النجارة والتشطيبات الخشبية للمشاريع السكنية والفندقية والتجارية: غرف فندقية، أبواب، مطابخ، أثاث. للمقاولين والمطورين العقاريين.',
    'Project Woodworks & Interior Finishing Solutions | Hotel Fit-out & Door Supply', 'Managing, executing, supplying and installing woodworks and wood finishing for residential, hotel and commercial projects, for contractors and developers.'],
  capabilities: ['قدراتنا التنفيذية | إدارة فنية وتصنيع وتوريد وتركيب لأعمال النجارة', 'الإدارة الفنية، التنسيق مع ورش التصنيع، التوريد وإدارة الموردين، فرق التركيب، الجودة والاستلام، وإدارة البرنامج الزمني لأعمال النجارة والتشطيبات الخشبية.',
    'Execution Capabilities | Technical Management, Supply & Installation of Woodworks', 'Technical management, coordination with manufacturing workshops, supply, installation teams, quality and handover, and schedule management for woodworks.'],
  portfolio: ['سابقة أعمالنا | معرض أعمال النجارة والأثاث والتشطيبات الخشبية', 'معرض أعمال الريان: مطابخ، غرف نوم، دريسنج روم، أبواب، أثاث فندقي، تجليد حوائط وتجهيز مشاريع في المدينة المنورة.',
    'Our Portfolio | Furniture, Carpentry & Wood Finishing Works', 'AL RAYAN portfolio: kitchens, bedrooms, dressing rooms, doors, hotel furniture, wall cladding and project fit-out in Madinah.'],
  industries: ['القطاعات التي نخدمها | فنادق ومجمعات سكنية ومطورون عقاريون ومقاولون', 'نخدم الفنادق والشقق الفندقية والمجمعات السكنية وشركات التطوير العقاري والمقاولات والمكاتب والمراكز التجارية والمطاعم بأعمال النجارة والتشطيبات الخشبية.',
    'Industries We Serve | Hotels, Developers & Contractors', 'We serve hotels, hotel apartments, residential compounds, developers, contractors, offices, malls and restaurants with carpentry and wood finishing.'],
  quality: ['الجودة وإدارة التنفيذ | مراحل تنفيذ أعمال النجارة والتشطيبات الخشبية', 'من استقبال الطلب وحصر الكميات BOQ إلى التصنيع والتوريد والتركيب وفحص الجودة والتسليم: آلية العمل في مشاريع النجارة والتشطيبات الخشبية.',
    'Quality & Project Management | Woodworks Execution Stages', 'From receiving the request and BOQ to manufacturing, supply, installation, quality inspection and handover: how we run woodworks projects.'],
  partners: ['شركاء النجاح والمشاريع | الريان للأثاث والديكور', 'نسعى لبناء شراكات ناجحة ومستدامة. شركاؤنا والمشاريع المتعاقد عليها وقيد التنفيذ والمكتملة.',
    'Our Partners & Projects | AL RAYAN Furniture & Decor', 'We strive to build successful and sustainable partnerships. Our partners and contracted, ongoing and completed projects.'],
  profile: ['الملف التعريفي والتأهيل الفني | الريان للأثاث والديكور', 'حمّل الملف التعريفي للريان ومستندات التأهيل الفني المتاحة للشركات والمطورين العقاريين والمقاولين.',
    'Company Profile & Prequalification | AL RAYAN', 'Download the AL RAYAN company profile and available technical prequalification documents for companies, developers and contractors.'],
  request: ['طلب تعاقد أو عرض سعر | أفراد وشركات ومشاريع في المدينة المنورة والسعودية', 'اطلب عرض سعر لأثاثك أو مشروعك: مسار للأفراد ومسار للشركات والمقاولين والمطورين العقاريين مع رفع المخططات وجداول الكميات.',
    'Request a Quote | Individuals, Companies & Projects in Saudi Arabia', 'Request a quote for your furniture or project: a track for individuals and a track for companies, contractors and developers, with drawings and BOQ upload.'],
  contact: ['تواصل معنا | الريان للأثاث والديكور – المدينة المنورة', 'تواصل مع الريان عبر الاتصال أو واتساب أو نموذج الطلب. المدينة المنورة، المملكة العربية السعودية.',
    'Contact Us | AL RAYAN Furniture & Decor, Madinah', 'Contact AL RAYAN by phone, WhatsApp or the request form. Madinah, Saudi Arabia.']
};
export function seo(key, lang, path) {
  const s = S[key]; const en = lang === 'en';
  const title = en ? s[2] : s[0], description = en ? s[3] : s[1];
  return { title: { absolute: title }, description, alternates: { canonical: path }, openGraph: { title, description, images: [{ url: '/og-image.png', width: 1200, height: 630, alt: company.nameEn }] } };
}
