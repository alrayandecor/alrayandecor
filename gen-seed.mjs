// يولّد supabase/seed.sql من src/config/services.data.json حتى لا يتكرر المحتوى.
import fs from 'node:fs';
const data = JSON.parse(fs.readFileSync('src/config/services.data.json', 'utf8'));
const q = (s) => `$$${s}$$`;
const arr = (a) => `ARRAY[${a.map(q).join(',')}]::text[]`;
let sql = '-- بيانات الخدمات السبع الأساسية (محتوى حقيقي من بيانات الشركة، وليس مشاريع).\n';
sql += 'insert into services (slug, sort_order, title_ar, title_en, short_ar, short_en, summary_ar, summary_en, items_ar, items_en) values\n';
sql += data.map(s => `(${q(s.slug)}, ${s.sort}, ${q(s.title_ar)}, ${q(s.title_en)}, ${q(s.short_ar)}, ${q(s.short_en)}, ${q(s.summary_ar)}, ${q(s.summary_en)}, ${arr(s.items_ar)}, ${arr(s.items_en)})`).join(',\n');
sql += '\non conflict (slug) do nothing;\n';
fs.writeFileSync('supabase/seed.sql', sql);
console.log('seed.sql written');
