export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/adminAuth';

const TABLES = ['services', 'projects', 'project_images', 'site_settings', 'site_content', 'site_sections', 'testimonials', 'maintenance_plans', 'videos', 'partners', 'contract_projects',
  'contract_project_images', 'company_files', 'crm_statuses', 'quotes', 'quote_files', 'quote_followups', 'events', 'audit_log'];
// نسخة احتياطية كاملة لبيانات الجداول بصيغة JSON (للمالك فقط). الملفات (الصور والمستندات) تُنسخ بسكربت scripts/backup.mjs.
export async function GET(req) {
  const a = await requireRole(req, ['owner']); if (a.response) return a.response;
  const dump = { exported_at: new Date().toISOString(), version: 1, tables: {}, errors: {} };
  for (const t of TABLES) {
    const { data, error } = await a.db.from(t).select('*').limit(100000);
    if (error) dump.errors[t] = error.message; else dump.tables[t] = data;
  }
  return new NextResponse(JSON.stringify(dump, null, 1), { headers: { 'content-type': 'application/json; charset=utf-8', 'content-disposition': `attachment; filename="alrayan-backup-${dump.exported_at.slice(0, 10)}.json"`, 'cache-control': 'no-store' } });
}
