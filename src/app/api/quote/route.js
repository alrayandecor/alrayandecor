export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { messages } from '@/lib/messages';
import { company } from '@/config/company';
import { buildWhatsappUrl } from '@/lib/whatsapp';
import { notifyAdmin, background } from '@/lib/email';
import { normalizePhone } from '@/config/countries';
import { cityNamesAr } from '@/config/cities';
import servicesData from '@/config/services.data.json';

const MAX_FILE = 5 * 1024 * 1024, MAX_FILES = 5;
// حد بسيط لكل IP (في الذاكرة). على Cloudflare/Vercel يُعاد تعيينه بين النسخ؛ للحماية الأقوى فعّلي Turnstile أو Rate Limiting من Cloudflare (انظر README).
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
  const fail = (error, status = 400, debug, code) => NextResponse.json({ ok: false, error, ...(code ? { code } : {}), ...(dev && debug ? { debug } : {}) }, { status });
  // رمز قصير للخطأ التقني يظهر للعميل/لكِ لتشخيص المشكلة بسرعة (لا يكشف أسرارًا)
  const classify = (e) => { const m = String(e?.message || e || ''); return /permission denied/i.test(m) ? 'DB_PERMISSION' : /schema cache|does not exist|relation .* does not/i.test(m) ? 'DB_TABLE' : /bucket|storage/i.test(m) ? 'STORAGE' : 'DB_ERROR'; };
  if (!form) return fail(f.errServer);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    const miss = [!url && 'NEXT_PUBLIC_SUPABASE_URL', !key && 'SUPABASE_SERVICE_ROLE_KEY'].filter(Boolean).join(', ');
    console.error('[quote] متغيرات البيئة ناقصة: ' + miss);
    return fail(f.errServer, 503, 'Missing env: ' + miss, 'ENV_MISSING');
  }

  if (form.get('website')) return NextResponse.json({ ok: true }); // فخ الروبوتات: حقل مخفي لا يملؤه إلا الآلي (لا يُحفظ شيء)
  const ip = (req.headers.get('x-forwarded-for') || req.headers.get('cf-connecting-ip') || 'unknown').split(',')[0].trim();
  if (limited(ip)) return fail(f.errRate, 429);

  const g = (k) => String(form.get(k) || '').trim();
  const v = { name: g('name'), cc: g('cc') || '+966', phone: g('phone'), city: g('city'), cityOther: g('city_other'), service: g('service'), serviceOther: g('service_other'), details: g('details'), discount: g('discount').toUpperCase() };

  if (v.name.length < 2 || v.name.length > 100) return fail(f.errName);
  const phone = normalizePhone(v.cc, v.phone); // يدمج المفتاح مع الرقم: +966551234567
  if (!phone) return fail(f.errPhone);
  let city;
  if (v.city === 'other') { if (v.cityOther.length < 2 || v.cityOther.length > 60) return fail(f.errCityOther); city = v.cityOther; }
  else if (cityNamesAr.includes(v.city)) city = v.city;
  else return fail(f.errCity, 400, 'unknown city: ' + v.city);
  if (!v.service) return fail(f.errService);
  if (v.service === 'other' && (v.serviceOther.length < 2 || v.serviceOther.length > 200)) return fail(f.errServiceOther);
  if (v.details.length < 5 || v.details.length > 2000) return fail(f.errDetails);

  // كود عجلة الحظ: صيغة معروفة فقط (يُنشأ في المتصفح؛ هو للتسويق وليس وسيلة دفع)
  const discount = /^RAYAN(15|20|50D)-[A-Z0-9]{4,8}$/.test(v.discount) ? v.discount : '';
  const files = form.getAll('files').filter((x) => typeof x === 'object' && x.size > 0);
  if (files.length > MAX_FILES) return fail(f.errFileCount);

  const db = createClient(url, key, { auth: { persistSession: false } });

  // الخدمة: "أخرى" لا تحتاج صفًا في القاعدة. أما الخدمات الثمانية فنبحث عنها بالـ slug.
  // إن لم يوجد الصف (مثلًا لم يُشغَّل seed.sql بعد) نُنشئه من الإعدادات الافتراضية بدل أن نرفض طلب العميل.
  let svc = null;
  if (v.service !== 'other') {
    const r = await db.from('services').select('id,title_ar').eq('slug', v.service).maybeSingle();
    svc = r.data;
    if (!svc) {
      const def = servicesData.find((s) => s.slug === v.service);
      if (!def) return fail(f.errService, 400, 'unknown service slug: ' + v.service);
      const up = await db.from('services').upsert({ slug: def.slug, sort_order: def.sort, title_ar: def.title_ar, title_en: def.title_en, short_ar: def.short_ar, short_en: def.short_en,
        summary_ar: def.summary_ar, summary_en: def.summary_en, items_ar: def.items_ar, items_en: def.items_en }, { onConflict: 'slug' }).select('id,title_ar').single();
      if (up.error || !up.data) { console.error('[quote] services upsert failed:', up.error?.message); return fail(f.errServer, 500, 'services table not ready: ' + (up.error?.message || 'no data'), classify(up.error)); }
      svc = up.data;
    }
  }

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
  let filesPhase = false; // true عندما نبدأ رفع المرفقات (لتمييز أخطاء التخزين)
  const rollback = async () => {
    if (uploaded.length) await db.storage.from('quote-files').remove(uploaded);
    await db.from('quotes').delete().eq('id', quoteId);
  };
  // نضيف الخدمة/المدينة الأخرى وكود الخصم إلى نص التفاصيل ليظهروا للإدارة حتى لو كان جدول القاعدة قديمًا.
  const extra = [];
  if (v.service === 'other') extra.push(`الخدمة المطلوبة (أخرى): ${v.serviceOther}`);
  if (v.city === 'other') extra.push(`المدينة (أخرى): ${city}`);
  if (discount) extra.push(`كود الخصم: ${discount}`);
  const detailsFull = extra.length ? `${v.details}\n\n— معلومات إضافية —\n${extra.join('\n')}` : v.details;
  const base = { id: quoteId, name: v.name, phone, city, service_id: svc?.id ?? null, details: detailsFull };
  const columnErr = (e) => /column|PGRST204|42703|schema cache/i.test(`${e?.code || ''} ${e?.message || ''}`);

  try {
    // المحاولة الأولى: بالأعمدة الحديثة (service_other + رقم الطلب). إن كان الجدول قديمًا نرجع للأعمدة الأساسية فقط.
    let ref = null;
    let ins = await db.from('quotes').insert({ ...base, service_other: v.service === 'other' ? v.serviceOther : '' }).select('number').single();
    if (ins.error && columnErr(ins.error)) {
      console.warn('[quote] جدول quotes قديم، سيتم الحفظ بالأعمدة الأساسية:', ins.error.message);
      ins = await db.from('quotes').insert(base);
      if (ins.error) throw ins.error;
      const num = await db.from('quotes').select('number').eq('id', quoteId).maybeSingle(); // قد لا يوجد العمود
      ref = num.data?.number ?? quoteId.slice(0, 8).toUpperCase();
    } else if (ins.error) { throw ins.error; }
    else { ref = ins.data?.number ?? quoteId.slice(0, 8).toUpperCase(); }

    for (const c of checked) { // لا مرفقات = لا حلقة ولا استدعاءات تخزين
      filesPhase = true;
      const path = `${quoteId}/${globalThis.crypto.randomUUID()}.${c.kind.ext}`;
      const up = await db.storage.from('quote-files').upload(path, new Blob([c.buf], { type: c.kind.mime }), { contentType: c.kind.mime, upsert: false });
      if (up.error) throw up.error;
      uploaded.push(path);
      const fi = await db.from('quote_files').insert({ quote_id: quoteId, path, name: c.name, size: c.buf.length, mime: c.kind.mime });
      if (fi.error) throw fi.error;
    }
    // لا نرد بنجاح (ولا نعطي رابط واتساب) إلا بعد حفظ الطلب والمرفقات فعليًا.
    const adminLink = `${company.siteUrl.replace(/\/$/, '')}/admin/quotes?open=${quoteId}`;
    const serviceLabel = svc ? svc.title_ar : `أخرى: ${v.serviceOther}`;
    const waUrl = buildWhatsappUrl({ base: company.whatsappUrl, number: ref, name: v.name, phone, city, service: serviceLabel, details: v.details, discount, fileCount: checked.length, adminLink });
    // إشعار البريد في الخلفية: لا يعطّل الحفظ ولا يفشل الطلب إن لم تُضف المفاتيح.
    await background(notifyAdmin({ ref, name: v.name, phone, city, service: serviceLabel, details: v.details, discount, fileCount: checked.length, adminLink }));
    return NextResponse.json({ ok: true, number: ref, waUrl });
  } catch (e) {
    console.error('[quote] فشل الحفظ:', e?.message || e);
    await rollback().catch(() => {});
    return fail(f.errServer, 500, String(e?.message || e), uploaded.length || filesPhase ? 'STORAGE' : classify(e));
  }
}
