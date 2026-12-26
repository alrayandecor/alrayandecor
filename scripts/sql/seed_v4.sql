-- حالات CRM العشر (تُضاف الناقصة فقط، ويمكن تعديل الأسماء من لوحة التحكم)
insert into public.crm_statuses (key, label_ar, label_en, sort_order)
select v.* from (values
  ('new', 'طلب جديد', 'New request', 1),
  ('reviewed', 'تمت مراجعة الطلب', 'Reviewed', 2),
  ('contacted', 'تم التواصل', 'Contacted', 3),
  ('awaiting_info', 'بانتظار بيانات إضافية', 'Awaiting information', 4),
  ('quote_preparing', 'عرض سعر قيد الإعداد', 'Quote in preparation', 5),
  ('quote_sent', 'تم إرسال العرض', 'Quote sent', 6),
  ('negotiating', 'قيد التفاوض', 'Negotiating', 7),
  ('contracted', 'تم التعاقد', 'Contracted', 8),
  ('not_suitable', 'غير مناسب حاليًا', 'Not suitable now', 9),
  ('closed', 'مغلق', 'Closed', 10)
) as v(key, label_ar, label_en, sort_order)
where not exists (select 1 from public.crm_statuses s where s.key = v.key);
-- ترحيل الحالات القديمة (الخمس الأولى) إلى الحالات الجديدة
update public.quotes set status = 'negotiating' where status = 'in_progress';
update public.quotes set status = 'contracted'  where status = 'completed';
update public.quotes set status = 'closed'      where status = 'archived';

-- أقسام الصفحة الرئيسية: الترتيب والإظهار (قابل للتعديل من لوحة التحكم)
insert into public.site_sections (key, visible, sort_order)
select v.* from (values
  ('trust', true, 1), ('intro', true, 2), ('services', true, 3), ('projects', true, 4), ('featured', true, 5), ('partners', true, 6),
  ('process', true, 7), ('why', true, 8), ('maintenance', true, 9), ('videos', true, 10), ('testimonials', true, 11), ('faq', true, 12), ('cta', true, 13), ('contact', true, 14)
) as v(key, visible, sort_order)
where not exists (select 1 from public.site_sections s where s.key = v.key);

