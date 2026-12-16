export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { messages } from '@/lib/messages';
import { company } from '@/config/company';
import { buildWhatsappUrl } from '@/lib/whatsapp';

const MAX_FILE = 5 * 1024 * 1024, MAX_FILES = 5;
// حد بسيط لكل IP (في الذاكرة). على Vercel قد يُعاد تعيينه بين الاستدعاءات؛ للحماية الأقوى استخدمي Cloudflare Turnstile (انظر README).
const hits = new Map();
const limited = (ip) => { const now = Date.now(); const a = (hits.get(ip) || []).filter((t) => now - t < 3600_000); a.push(now); hits.set(ip, a); return a.length > 6; };

// التحقق من نوع الملف الحقيقي عبر البايتات الأولى وليس الامتداد فقط (بدون Buffer ليعمل على Edge).
const ascii = (b, from, to) => String.fromCharCode(...b.subarray(from, to));
function sniff(b) {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (b.length > 8 && b[0] === 0x89 && ascii(b, 1, 4) === 'PNG' && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return { ext: 'png', mime: 'image/png' };
  if (b.length > 12 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP') return { ext: 'webp', mime: 'image/webp' };
  if (b.length > 4 && ascii(b, 0, 5) === '%PDF-') return { ext: 'pdf', mime: 'application/pdf' };
  return null;
}

export async function POST(req) {
  const form = await req.formData().catch(() => null);
  const lang = form?.get('lang') === 'en' ? 'en' : 'ar';
  const f = messages[lang].f;
  const dev = process.env.NODE_ENV !== 'production';
  const fail = (error, status = 400, debug) => NextResponse.json({ ok: false, error, ...(dev && debug ? { debug } : {}) }, { status });
  if (!form) return fail(f.errServer);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    const miss = [!url && 'NEXT_PUBLIC_SUPABASE_URL', !key && 'SUPABASE_SERVICE_ROLE_KEY'].filter(Boolean).join(', ');
    console.error('[quote] متغيرات البيئة ناقصة: ' + miss);
    return fail(f.errServer, 503, 'Missing env: ' + miss + ' (ضعيها في .env.local ثم أعيدي تشغيل npm run dev)');
  }

  if (form.get('website')) return NextResponse.json({ ok: true }); // فخ الروبوتات: حقل مخفي لا يملؤه إلا الآلي (لا يُحفظ شيء)
  const ip = (req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
  if (limited(ip)) return fail(f.errRate, 429);

  const v = Object.fromEntries(['name', 'phone', 'city', 'service', 'details'].map((k) => [k, String(form.get(k) || '').trim()]));
  if (v.name.length < 2 || v.name.length > 100) return fail(f.errName);
  if (!/^[+0-9\s-]{7,20}$/.test(v.phone)) return fail(f.errPhone);
  if (v.city.length < 2 || v.city.length > 60) return fail(f.errCity);
  if (v.details.length < 5 || v.details.length > 2000) return fail(f.errDetails);

  const files = form.getAll('files').filter((x) => typeof x === 'object' && x.size > 0);
  if (files.length > MAX_FILES) return fail(f.errFileCount);

  const db = createClient(url, key, { auth: { persistSession: false } });
  const { data: svc } = await db.from('services').select('id,title_ar').eq('slug', v.service).maybeSingle();
  if (!svc) return fail(f.errService);

  const checked = [];
  for (const file of files) {
    if (file.size > MAX_FILE) return fail(f.errFileSize);
    const buf = new Uint8Array(await file.arrayBuffer());
    const kind = sniff(buf);
    if (!kind) return fail(f.errFileType);
    checked.push({ buf, kind, name: String(file.name || 'file').slice(0, 120) });
  }

  const quoteId = globalThis.crypto.randomUUID();
  const uploaded = [];
  const rollback = async () => {
    if (uploaded.length) await db.storage.from('quote-files').remove(uploaded);
    await db.from('quotes').delete().eq('id', quoteId);
  };
  try {
    const { data: row, error } = await db.from('quotes').insert({ id: quoteId, name: v.name, phone: v.phone, city: v.city, service_id: svc.id, details: v.details }).select('number').single();
    if (error) throw error;
    if (!row?.number) throw new Error('no quote number returned');
    for (const c of checked) {
      const path = `${quoteId}/${globalThis.crypto.randomUUID()}.${c.kind.ext}`;
      const up = await db.storage.from('quote-files').upload(path, new Blob([c.buf], { type: c.kind.mime }), { contentType: c.kind.mime, upsert: false });
      if (up.error) throw up.error;
      uploaded.push(path);
      const ins = await db.from('quote_files').insert({ quote_id: quoteId, path, name: c.name, size: c.buf.length, mime: c.kind.mime });
      if (ins.error) throw ins.error;
    }
    // لا نرد بنجاح (ولا نعطي رابط واتساب) إلا بعد حفظ الطلب والمرفقات فعليًا.
    const adminLink = `${company.siteUrl.replace(/\/$/, '')}/admin/quotes?open=${quoteId}`;
    const waUrl = buildWhatsappUrl({ base: company.whatsappUrl, number: row.number, name: v.name, phone: v.phone, city: v.city,
      service: svc.title_ar, details: v.details, fileCount: checked.length, adminLink });
    return NextResponse.json({ ok: true, number: row.number, waUrl });
  } catch (e) {
    console.error('[quote] فشل الحفظ:', e?.message || e);
    await rollback().catch(() => {});
    return fail(f.errServer, 500, String(e?.message || e));
  }
}
