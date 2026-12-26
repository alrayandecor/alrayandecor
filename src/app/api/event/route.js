export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/adminAuth';

// أحداث استخدام مجهولة (بدون IP أو بيانات شخصية): ضغطات واتساب والاتصال. للإحصاءات في لوحة التحكم.
const OK = ['whatsapp_click', 'call_click', 'email_click'];
const hits = new Map();
export async function POST(req) {
  const ip = (req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim();
  const now = Date.now(); const a = (hits.get(ip) || []).filter((t) => now - t < 60000); a.push(now); hits.set(ip, a);
  if (a.length > 40) return new NextResponse(null, { status: 429 });
  const b = await req.json().catch(() => null);
  if (!b || !OK.includes(b.type)) return new NextResponse(null, { status: 400 });
  const db = adminDb(); if (!db) return new NextResponse(null, { status: 204 });
  await db.from('events').insert({ type: b.type, path: String(b.path || '').slice(0, 200), lang: b.lang === 'en' ? 'en' : 'ar' }).then(() => {}, () => {});
  return new NextResponse(null, { status: 204 });
}
