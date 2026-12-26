#!/usr/bin/env node
// استعادة من مجلد نسخة أنشأه backup.mjs: يعيد رفع الملفات ثم يُدرج/يحدّث صفوف الجداول (upsert بالمعرّف). لا يحذف شيئًا موجودًا.
// الاستخدام: node scripts/restore.mjs backups/2026-12-20T10-00-00     (على قاعدة جديدة شغّلي supabase/fix-all.sql أولًا)
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

if (fs.existsSync('.env.local')) for (const l of fs.readFileSync('.env.local', 'utf8').split('\n')) { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ''); }
const dir = process.argv[2];
if (!dir || !fs.existsSync(path.join(dir, 'tables'))) { console.error('الاستخدام: node scripts/restore.mjs backups/<مجلد النسخة>'); process.exit(1); }
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
// ترتيب يراعي المفاتيح الأجنبية
const ORDER = ['services', 'partners', 'crm_statuses', 'site_settings', 'site_content', 'site_sections', 'testimonials', 'maintenance_plans', 'videos', 'projects', 'project_images', 'contract_projects', 'contract_project_images',
  'company_files', 'quotes', 'quote_files', 'quote_followups', 'events', 'audit_log'];
const walk = (d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])) : [];
let nf = 0;
for (const bucket of fs.existsSync(path.join(dir, 'files')) ? fs.readdirSync(path.join(dir, 'files')) : []) {
  for (const f of walk(path.join(dir, 'files', bucket))) {
    const rel = path.relative(path.join(dir, 'files', bucket), f).split(path.sep).join('/');
    const { error } = await db.storage.from(bucket).upload(rel, fs.readFileSync(f), { upsert: true }); if (error) console.warn('ملف:', bucket, rel, error.message); else nf++;
  }
}
console.log('ملفات مُعادة:', nf);
for (const t of ORDER) {
  const file = path.join(dir, 'tables', `${t}.json`); if (!fs.existsSync(file)) continue;
  const rows = JSON.parse(fs.readFileSync(file, 'utf8')); if (!rows.length) continue;
  const key = t === 'crm_statuses' || t === 'site_content' || t === 'site_sections' ? 'key' : 'id';
  for (let i = 0; i < rows.length; i += 200) { const { error } = await db.from(t).upsert(rows.slice(i, i + 200), { onConflict: key }); if (error) { console.warn(`${t}:`, error.message); break; } }
  console.log(t, rows.length);
}
console.log('تمت الاستعادة. (جدول admins لا يُستعاد تلقائيًا: أضيفي المديرين من fix-all.sql أو صفحة المستخدمين.)');
