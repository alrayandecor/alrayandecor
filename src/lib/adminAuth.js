import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// التحقق من هوية المدير ودوره على السيرفر بمفتاح service_role. يقبل أعمدة user_id / id / uid / email في جدول admins.
const KEYS = ['user_id', 'id', 'uid', 'user', 'auth_id', 'email', 'user_email', 'mail'];
const RANK = { owner: 0, editor: 1, sales: 2 };
export function adminDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
}
export async function identify(req) {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return { status: 401, reason: 'no_token' };
  const db = adminDb(); if (!db) return { status: 503, reason: 'server_not_configured', fallback: true };
  const { data, error } = await db.auth.getUser(token);
  const user = data?.user; if (error || !user) return { status: 401, reason: 'invalid_session' };
  const { data: rows, error: e2 } = await db.from('admins').select('*').limit(1000);
  if (e2) return { status: 500, reason: 'admins_unreadable', detail: e2.message, user };
  const uid = String(user.id).toLowerCase(), email = String(user.email || '').toLowerCase();
  const mine = (rows || []).filter((r) => KEYS.some((k) => { const v = r[k]; if (v == null) return false; const s = String(v).trim().toLowerCase(); return s === uid || (email && s === email); }));
  if (!mine.length) return { status: 403, reason: 'not_admin', user, adminsCount: (rows || []).length, columns: rows?.[0] ? Object.keys(rows[0]) : [] };
  const role = mine.map((r) => r.role || 'owner').sort((a, b) => (RANK[a] ?? 9) - (RANK[b] ?? 9))[0];
  return { ok: true, db, user, role, rows };
}
// يتحقق من الدور المطلوب. يُرجع { ok, db, user, role } أو { response }
export async function requireRole(req, roles) {
  const r = await identify(req);
  if (!r.ok) return { response: NextResponse.json({ ok: false, reason: r.reason }, { status: r.status }) };
  if (roles && !roles.includes(r.role)) return { response: NextResponse.json({ ok: false, reason: 'forbidden', role: r.role }, { status: 403 }) };
  return r;
}
