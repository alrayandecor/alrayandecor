export const runtime = 'edge';
export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/adminAuth';
import { SLOTS, pickSlot, makeCode, PRIZE_TTL_DAYS } from '@/lib/wheel';

const today = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10); // توقيت السعودية
const IP_DAILY = 5; // شبكات الجوال تشترك في IP واحد
const view = (r) => r && { slot: r.slot, prize: r.code && !r.quote_id ? { code: r.code, kind: SLOTS[r.slot].kind, ar: SLOTS[r.slot].full_ar, en: SLOTS[r.slot].full_en, at: Date.parse(r.created_at) } : null };
const down = () => NextResponse.json({ ok: false }, { status: 503 });
const find = (db, vid) => db.from('wheel_spins').select('*').eq('visitor', vid).eq('day', today()).maybeSingle();

export async function GET(req) {
  const db = adminDb(); if (!db) return down();
  const vid = req.cookies.get('rayan_vid')?.value;
  const since = new Date(Date.now() - PRIZE_TTL_DAYS * 864e5).toISOString();
  if (!vid) return NextResponse.json({ ok: true, today: null, prize: null });
  const { data, error } = await db.from('wheel_spins').select('*').eq('visitor', vid).gte('created_at', since).order('created_at', { ascending: false });
  if (error) return down();
  return NextResponse.json({ ok: true, today: view(data.find((r) => r.day === today())) || null, prize: view(data.find((r) => r.code && !r.quote_id))?.prize || null });
}

export async function POST(req) {
  const db = adminDb(); if (!db) return down();
  const vid = req.cookies.get('rayan_vid')?.value || crypto.randomUUID();
  const ip = req.headers.get('cf-connecting-ip') || (req.headers.get('x-forwarded-for') || 'unknown').split(',')[0];
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${ip}|${process.env.SUPABASE_SERVICE_ROLE_KEY}`));
  const ipHash = [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
  let { data: row, error } = await find(db, vid);
  if (error) return down();
  if (!row) {
    const c = await db.from('wheel_spins').select('id', { count: 'exact', head: true }).eq('ip_hash', ipHash).eq('day', today());
    if (c.error) return down();
    if (c.count >= IP_DAILY) return NextResponse.json({ ok: false, limit: true }, { status: 429 });
    const slot = pickSlot(); const kind = SLOTS[slot].kind;
    const ins = await db.from('wheel_spins').insert({ visitor: vid, ip_hash: ipHash, day: today(), slot, code: kind ? makeCode(kind) : null }).select('*').single();
    row = ins.data || (await find(db, vid)).data;
    if (!row) return down();
  }
  const res = NextResponse.json({ ok: true, today: view(row) });
  res.cookies.set('rayan_vid', vid, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 31536000 });
  return res;
}
