# دليل الإدارة والتسليم

## 1) أول تشغيل
1. أنشئي مشروع Supabase. في SQL Editor شغّلي `supabase/fix-all.sql` كاملًا (آمن لإعادة التشغيل).
2. Authentication > Users: أنشئي حسابك. ثم أضيفيه مالكًا: `insert into admins (user_id, role) select id, 'owner' from auth.users where lower(email) = lower('بريدك');`
3. Authentication > Providers: أوقفي تسجيل المستخدمين الجدد. وفي URL Configuration أضيفي `https://دومينك/admin/reset` إلى Redirect URLs (لاستعادة كلمة المرور).
4. متغيرات البيئة في Cloudflare Pages (انظر `.env.example`): `NEXT_PUBLIC_SUPABASE_URL` و`NEXT_PUBLIC_SUPABASE_ANON_KEY` و`NEXT_PUBLIC_SITE_URL` (وقت البناء)، و`SUPABASE_SERVICE_ROLE_KEY` سرّ، واختياريًا `RESEND_API_KEY` و`ADMIN_EMAIL`.
5. Build command: `node scripts/fix-edge.mjs && npx @cloudflare/next-on-pages` ، Output: `.vercel/output/static` ، وفعّلي `nodejs_compat`.

## 2) الإدارة اليومية (/admin)
- **الصفحات والنصوص:** نصوص كل صفحة بالعربية والإنجليزية، وترتيب/إظهار أقسام الرئيسية، ورسائل واتساب.
- **الخدمات / معرض الأعمال:** إضافة وتعديل وإخفاء وترتيب. الأعمال: تصنيف + قطاع + مدينة + صور (قبل/بعد) + فيديو.
- **الشركاء والمشاريع:** لا يظهر أي شيء قبل تفعيل «تمت موافقة الجهة على النشر» و«ظاهر». غيّري حالة المشروع (متعاقد ← قيد التنفيذ ← مكتمل) بزر واحد.
- **الملفات:** ارفعي الملف التعريفي وملفات التأهيل (عامة للتحميل، لا ترفعي سرّيًا).
- **الطلبات وCRM:** افتحي الطلب، غيّري الحالة، سجّلي المتابعات وموعد المتابعة القادم، نزّلي المرفقات، صدّري Excel/CSV.
- **المستخدمون:** المالك فقط. أدوار: مالك / محرر / مبيعات.

## 3) النسخ الاحتياطي والاستعادة
- من اللوحة: «النسخ الاحتياطي» ينزّل JSON بالجداول (لا الملفات).
- كاملة: `node scripts/backup.mjs` (جداول + ملفات) ← `backups/`. استعادة: `node scripts/restore.mjs backups/<المجلد>` (على قاعدة جديدة شغّلي fix-all.sql أولًا). **جرّبي الاستعادة على مشروع تجريبي قبل الاعتماد عليها.**
- جدولة أسبوعية: `.github/workflows/backup.yml` (يحتاج أسرارًا في GitHub).

## 4) النقل والملكية
الكود والبيانات والملفات كلها قابلة للنقل: الكود على GitHub، البيانات والملفات عبر سكربت النسخ. سجّلي الحسابات (Cloudflare، Supabase، GitHub، النطاق، Resend، Google) باسم الريان وبريد الشركة، ولا تتركيها على حساب مطور.
