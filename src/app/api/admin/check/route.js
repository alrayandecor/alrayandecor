export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { identify } from '@/lib/adminAuth';

// التحقق من صلاحية المدير ودوره (owner / editor / sales) على السيرفر.
export async function GET(req) {
  const r = await identify(req);
  if (r.ok) return NextResponse.json({ ok: true, role: r.role, email: r.user.email });
  const body = { ok: false, reason: r.reason };
  if (r.fallback) body.fallback = true;
  if (r.user) Object.assign(body, { uid: r.user.id, email: r.user.email, detail: r.detail, adminsCount: r.adminsCount, columns: r.columns });
  return NextResponse.json(body, { status: r.status });
}
