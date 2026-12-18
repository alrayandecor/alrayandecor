// يولّد supabase/seed.sql من src/config/services.data.json حتى لا يتكرر المحتوى.
import fs from 'node:fs';
const data = JSON.parse(fs.readFileSync('src/config/services.data.json', 'utf8'));
const q = (s) => `$$${s}$$`;
const arr = (a) => `ARRAY[${a.map(q).join(',')}]::text[]`;
let sql = '-- بيانات الخدمات السبع الأساسية (محتوى حقيقي من بيانات الشركة، وليس مشاريع).\n';
sql += 'insert into services (slug, sort_order, title_ar, title_en, short_ar, short_en, summary_ar, summary_en, items_ar, items_en) values\n';
sql += data.map(s => `(${q(s.slug)}, ${s.sort}, ${q(s.title_ar)}, ${q(s.title_en)}, ${q(s.short_ar)}, ${q(s.short_en)}, ${q(s.summary_ar)}, ${q(s.summary_en)}, ${arr(s.items_ar)}, ${arr(s.items_en)})`).join(',\n');
sql += '\non conflict (slug) do nothing;\n';
const plans = JSON.parse(fs.readFileSync('src/config/plans.data.json', 'utf8'));
sql += '\n-- باقات الصيانة والضمان (نصوص عامة قابلة للتعديل من لوحة التحكم؛ بدون أسعار أو مدد).\n';
sql += 'insert into maintenance_plans (sort_order, name_ar, name_en, audience_ar, audience_en, features_ar, features_en, highlight)\nselect * from (values\n';
sql += plans.map(p => `(${p.sort}, ${q(p.name_ar)}, ${q(p.name_en)}, ${q(p.audience_ar)}, ${q(p.audience_en)}, ${arr(p.features_ar)}, ${arr(p.features_en)}, ${p.highlight})`).join(',\n');
sql += '\n) as v(sort_order, name_ar, name_en, audience_ar, audience_en, features_ar, features_en, highlight)\nwhere not exists (select 1 from maintenance_plans);\n';
fs.writeFileSync('supabase/seed.sql', sql);
console.log('seed.sql written');
