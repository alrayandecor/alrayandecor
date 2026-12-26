export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/adminAuth';

const ROLES = ['owner', 'editor', 'sales'];
const bad = (m, s = 400) => NextResponse.json({ ok: false, error: m }, { status: s });
// إدارة المستخدمين الإداريين: للمالك (owner) فقط. تحمي من حذف/تخفيض آخر مالك.
export async function GET(req) {
  const a = await requireRole(req, ['owner']); if (a.response) return a.response;
  const out = [];
  for (const r of a.rows) {
    const uid = r.user_id || r.id || r.uid; let email = r.email || '';
    if (uid) { try { const { data } = await a.db.auth.admin.getUserById(String(uid)); email = data?.user?.email || email; } catch { /* صف قديم بمعرّف غير صالح: نكتفي بما في الجدول */ } }
    out.push({ user_id: uid, email, role: r.role || 'owner', created_at: r.created_at || null });
  }
  return NextResponse.json({ ok: true, users: out, me: a.user.id });
}
export async function POST(req) {
  const a = await requireRole(req, ['owner']); if (a.response) return a.response;
  const b = await req.json().catch(() => ({}));
  const email = String(b.email || '').trim().toLowerCase(), role = b.role, password = String(b.password || '');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return bad('بريد غير صالح');
  if (!ROLES.includes(role)) return bad('دور غير صالح');
  if (password.length < 10) return bad('كلمة المرور يجب ألا تقل عن 10 أحرف');
  const { data, error } = await a.db.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data?.user) return bad('تعذّر إنشاء المستخدم: ' + (error?.message || 'خطأ'), 400);
  const ins = await a.db.from('admins').insert({ user_id: data.user.id, email, role });
  if (ins.error) return bad('أُنشئ المستخدم لكن تعذّرت إضافته للمديرين: ' + ins.error.message, 500);
  return NextResponse.json({ ok: true, user_id: data.user.id });
}
export async function PATCH(req) {
  const a = await requireRole(req, ['owner']); if (a.response) return a.response;
  const b = await req.json().catch(() => ({}));
  if (!ROLES.includes(b.role) || !b.user_id) return bad('بيانات غير صالحة');
  const owners = a.rows.filter((r) => (r.role || 'owner') === 'owner');
  const target = a.rows.find((r) => String(r.user_id || r.id) === String(b.user_id));
  if (!target) return bad('المستخدم غير موجود', 404);
  if ((target.role || 'owner') === 'owner' && b.role !== 'owner' && owners.length <= 1) return bad('لا يمكن تخفيض آخر مالك');
  const col = 'user_id' in target ? 'user_id' : 'id';
  const { error } = await a.db.from('admins').update({ role: b.role }).eq(col, b.user_id);
  return error ? bad(error.message, 500) : NextResponse.json({ ok: true });
}
export async function DELETE(req) {
  const a = await requireRole(req, ['owner']); if (a.response) return a.response;
  const b = await req.json().catch(() => ({}));
  const target = a.rows.find((r) => String(r.user_id || r.id) === String(b.user_id));
  if (!target) return bad('المستخدم غير موجود', 404);
  if (String(b.user_id) === String(a.user.id)) return bad('لا يمكنك حذف نفسك');
  const owners = a.rows.filter((r) => (r.role || 'owner') === 'owner');
  if ((target.role || 'owner') === 'owner' && owners.length <= 1) return bad('لا يمكن حذف آخر مالك');
  const col = 'user_id' in target ? 'user_id' : 'id';
  const { error } = await a.db.from('admins').delete().eq(col, b.user_id); // يزيل صلاحية الإدارة فقط (حساب الدخول يبقى)
  return error ? bad(error.message, 500) : NextResponse.json({ ok: true });
}
