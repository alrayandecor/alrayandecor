#!/usr/bin/env node
// نسخة احتياطية كاملة: كل الجداول (JSON) + كل ملفات التخزين (صور/مستندات/فيديو/مرفقات العملاء) إلى مجلد backups/<التاريخ>.
// الاستخدام: node scripts/backup.mjs     (يقرأ NEXT_PUBLIC_SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY من .env.local أو من البيئة)
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

if (fs.existsSync('.env.local')) for (const l of fs.readFileSync('.env.local', 'utf8').split('\n')) { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ''); }
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('أضيفي NEXT_PUBLIC_SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY في .env.local'); process.exit(1); }
const db = createClient(url, key, { auth: { persistSession: false } });
export const TABLES = ['admins', 'services', 'projects', 'project_images', 'site_settings', 'site_content', 'site_sections', 'testimonials', 'maintenance_plans', 'videos', 'partners', 'contract_projects',
  'contract_project_images', 'company_files', 'crm_statuses', 'quotes', 'quote_files', 'quote_followups', 'events', 'audit_log'];
const BUCKETS = ['media', 'company-files', 'videos', 'quote-files'];
const out = path.join('backups', new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19));
fs.mkdirSync(path.join(out, 'tables'), { recursive: true });
const report = { created_at: new Date().toISOString(), tables: {}, files: {}, errors: [] };
for (const t of TABLES) {
  const { data, error } = await db.from(t).select('*').limit(1000000);
  if (error) { report.errors.push(`${t}: ${error.message}`); continue; }
  fs.writeFileSync(path.join(out, 'tables', `${t}.json`), JSON.stringify(data, null, 1)); report.tables[t] = data.length;
}
async function walk(bucket, prefix = '') {
  const { data, error } = await db.storage.from(bucket).list(prefix, { limit: 1000 });
  if (error) { report.errors.push(`${bucket}/${prefix}: ${error.message}`); return; }
  for (const it of data) {
    const p = prefix ? `${prefix}/${it.name}` : it.name;
    if (it.id === null || it.metadata === null) { await walk(bucket, p); continue; } // مجلد
    const { data: blob, error: e2 } = await db.storage.from(bucket).download(p);
    if (e2) { report.errors.push(`${bucket}/${p}: ${e2.message}`); continue; }
    const dest = path.join(out, 'files', bucket, p); fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, Buffer.from(await blob.arrayBuffer())); report.files[bucket] = (report.files[bucket] || 0) + 1;
  }
}
for (const b of BUCKETS) await walk(b);
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
console.log('تم النسخ إلى', out); console.log('الجداول:', report.tables); console.log('الملفات:', report.files);
if (report.errors.length) { console.warn('تحذيرات:', report.errors); process.exitCode = 2; }
