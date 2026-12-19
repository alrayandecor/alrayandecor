export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// التحقق من صلاحية المدير على السيرفر بمفتاح service_role (لا يتأثر بقيود RLS).
// يقبل المدير إن طابق أي عمود معروف في جدول admins معرّف المستخدم (UID) أو بريده.
const KEYS = ['user_id', 'id', 'uid', 'user', 'auth_id', 'email', 'user_email', 'mail'];
export async function GET(req) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return NextResponse.json({ ok: false, reason: 'no_token' }, { status: 401 });
  if (!url || !key) return NextResponse.json({ ok: false, reason: 'server_not_configured', fallback: true }, { status: 503 });

  const db = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await db.auth.getUser(token);
  const user = data?.user;
  if (error || !user) return NextResponse.json({ ok: false, reason: 'invalid_session' }, { status: 401 });

  const { data: rows, error: e2 } = await db.from('admins').select('*').limit(1000);
  if (e2) return NextResponse.json({ ok: false, reason: 'admins_unreadable', detail: e2.message, uid: user.id, email: user.email }, { status: 500 });

  const uid = String(user.id).toLowerCase(), email = String(user.email || '').toLowerCase();
  const hit = (rows || []).some((r) => KEYS.some((k) => {
    const v = r[k]; if (v == null) return false;
    const s = String(v).trim().toLowerCase();
    return s === uid || (email && s === email);
  }));
  if (hit) return NextResponse.json({ ok: true });
  return NextResponse.json({ ok: false, reason: 'not_admin', uid: user.id, email: user.email, adminsCount: (rows || []).length, columns: rows?.[0] ? Object.keys(rows[0]) : [] }, { status: 403 });
}
