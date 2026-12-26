export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { messages } from '@/lib/messages';
import { company } from '@/config/company';
import { buildWhatsappUrl, buildCompanyWhatsappUrl } from '@/lib/whatsapp';
import { notifyAdmin, background } from '@/lib/email';
import { normalizePhone } from '@/config/countries';
import { cityNamesAr } from '@/config/cities';
import { PROJECT_TYPES, COOPERATION_TYPES, PREFERRED_CONTACT, lab } from '@/config/taxonomy';
import servicesData from '@/config/services.data.json';

const LIMITS = { individual: { files: 5, size: 5 * 1024 * 1024, kinds: ['jpg', 'png', 'webp', 'pdf'] }, company: { files: 8, size: 10 * 1024 * 1024, kinds: ['jpg', 'png', 'webp', 'pdf', 'xlsx', 'xls', 'docx', 'doc'] } };
const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', xls: 'application/vnd.ms-excel',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', doc: 'application/msword' };
// حد بسيط لكل IP (في الذاكرة). على Cloudflare يُعاد تعيينه بين النسخ؛ للحماية الأقوى فعّلي Turnstile أو Rate Limiting من Cloudflare (انظر README).
const hits = new Map();
const limited = (ip) => { const now = Date.now(); const a = (hits.get(ip) || []).filter((t) => now - t < 3600_000); a.push(now); hits.set(ip, a); return a.length > 10; };

// التحقق من نوع الملف الحقيقي عبر البايتات الأولى وليس الامتداد فقط (بدون Buffer ليعمل على Edge).
const ascii = (b, from, to) => { let s = ''; for (let i = from; i < Math.min(to, b.length); i++) s += String.fromCharCode(b[i]); return s; };
function sniff(b, name) {
  const ext = String(name || '').split('.').pop().toLowerCase();
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.length > 8 && b[0] === 0x89 && ascii(b, 1, 4) === 'PNG' && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return 'png';
  if (b.length > 12 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP') return 'webp';
  if (b.length > 4 && ascii(b, 0, 5) === '%PDF-') return 'pdf';
  // ملفات Office الحديثة (xlsx/docx) هي ZIP يحتوي [Content_Types].xml في بدايته
  if (b.length > 30 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04 && ['xlsx', 'docx'].includes(ext) && ascii(b, 0, 6000).includes('[Content_Types].xml')) return ext;
  // ملفات Office القديمة (xls/doc) بصيغة OLE2
  if (b.length > 8 && b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0 && b[4] === 0xa1 && b[5] === 0xb1 && b[6] === 0x1a && b[7] === 0xe1 && ['xls', 'doc'].includes(ext)) return ext;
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
  const ip = (req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
  if (limited(ip)) return fail(f.errRate, 429);

  const g = (k) => String(form.get(k) || '').trim();
  const type = g('type') === 'company' ? 'company' : 'individual';
  const isCo = type === 'company';
  if (g('consent') !== '1') return fail(f.errConsent); // موافقة العميل على معالجة بياناته إلزامية

  // ----- الحقول المشتركة
  const phone = normalizePhone(g('cc') || '+966', g('phone')); // يدمج المفتاح مع الرقم: +966551234567
  if (!phone) return fail(f.errPhone);
  const cityRaw = g('city'); let city;
  if (cityRaw === 'other') { const o = g('city_other'); if (o.length < 2 || o.length > 60) return fail(f.errCityOther); city = o; }
  else if (cityNamesAr.includes(cityRaw)) city = cityRaw; else return fail(f.errCity, 400, 'unknown city: ' + cityRaw);
  const discount = /^RAYAN(15|20|50D)-[A-Z0-9]{4,8}$/.test(g('discount').toUpperCase()) ? g('discount').toUpperCase() : ''; // كود عجلة الحظ: صيغة معروفة فقط
  const dateOk = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : null);

  const v = { name: g('name'), details: g('details'), service: g('service'), serviceOther: g('service_other'), measurements: g('measurements'), preferred: g('preferred_contact'),
    companyName: g('company_name'), contact: g('contact_person'), jobTitle: g('job_title'), email: g('email'), projectName: g('project_name'), projectLocation: g('project_location'),
    projectType: g('project_type'), scope: g('scope'), cooperation: g('cooperation_type'), budget: g('budget'), startDate: dateOk(g('start_date')), deliveryDate: dateOk(g('delivery_date')), notes: g('notes') };
  let svc = null, serviceLabel = '';
  const db = createClient(url, key, { auth: { persistSession: false } });

  if (!isCo) {
    if (v.name.length < 2 || v.name.length > 100) return fail(f.errName);
    if (!v.service) return fail(f.errService);
    if (v.service === 'other' && (v.serviceOther.length < 2 || v.serviceOther.length > 200)) return fail(f.errServiceOther);
    if (v.details.length < 5 || v.details.length > 2000) return fail(f.errDetails);
    if (v.preferred && !PREFERRED_CONTACT.some((x) => x[0] === v.preferred)) v.preferred = '';
    if (v.service !== 'other') {
      // نبحث عن الخدمة بالـ slug. إن لم يوجد الصف (مثلًا لم يُشغَّل seed بعد) ننشئه من الإعدادات الافتراضية بدل رفض طلب العميل.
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
    serviceLabel = svc ? svc.title_ar : `أخرى: ${v.serviceOther}`;
  } else {
    if (v.companyName.length < 2 || v.companyName.length > 150) return fail(f.errCompany);
    if (v.contact.length < 2 || v.contact.length > 100) return fail(f.errContact);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email) || v.email.length > 150) return fail(f.errEmail);
    if (v.projectName.length < 2 || v.projectName.length > 150) return fail(f.errProject);
    if (!PROJECT_TYPES.some((x) => x[0] === v.projectType)) return fail(f.errProjectType);
    if (!COOPERATION_TYPES.some((x) => x[0] === v.cooperation)) return fail(f.errCooperation);
    if (v.scope.length < 3 || v.scope.length > 2000) return fail(f.errScope);
    if (v.details.length < 5 || v.details.length > 3000) return fail(f.errDetails);
    if (v.notes.length > 2000 || v.budget.length > 100 || v.jobTitle.length > 100 || v.projectLocation.length > 200) return fail(f.errServer);
    v.name = v.contact; serviceLabel = lab(COOPERATION_TYPES, v.cooperation, 'ar');
  }

  // ----- المرفقات (أنواع وأحجام حسب المسار) مع فحص البايتات الحقيقية
  const L = LIMITS[type];
  const files = form.getAll('files').filter((x) => typeof x === 'object' && x.size > 0);
  if (files.length > L.files) return fail(f.errFileCount);
  const checked = [];
  for (const file of files) {
    if (file.size > L.size) return fail(f.errFileSize);
    const buf = new Uint8Array(await file.arrayBuffer());
    const ext = sniff(buf, file.name);
    if (!ext || !L.kinds.includes(ext)) return fail(f.errFileType);
    checked.push({ buf, ext, mime: MIME[ext], name: String(file.name || 'file').slice(0, 120) });
  }

  const quoteId = globalThis.crypto.randomUUID();
  const uploaded = [];
  let filesPhase = false; // true عندما نبدأ رفع المرفقات (لتمييز أخطاء التخزين)
  const rollback = async () => {
    if (uploaded.length) await db.storage.from('quote-files').remove(uploaded);
    await db.from('quotes').delete().eq('id', quoteId);
  };

  // نص التفاصيل: يحمل الخدمة/المدينة الأخرى وكود الخصم ليظهروا للإدارة حتى لو كان جدول القاعدة قديمًا.
  const extra = [];
  if (!isCo && v.service === 'other') extra.push(`الخدمة المطلوبة (أخرى): ${v.serviceOther}`);
  if (cityRaw === 'other') extra.push(`المدينة (أخرى): ${city}`);
  if (!isCo && v.measurements) extra.push(`المقاسات/التفاصيل: ${v.measurements}`);
  if (isCo && v.notes) extra.push(`ملاحظات إضافية: ${v.notes}`);
  if (discount) extra.push(`كود الخصم: ${discount}`);
  const detailsFull = extra.length ? `${v.details}\n\n— معلومات إضافية —\n${extra.join('\n')}` : v.details;
  // تركيب نصي شامل لطلب الشركات يُستخدم فقط عند وجود جدول قديم بلا الأعمدة الجديدة
  const compatDetails = isCo ? [`[طلب شركة/مشروع]`, `الشركة: ${v.companyName}`, `مسؤول التواصل: ${v.contact}${v.jobTitle ? ` (${v.jobTitle})` : ''}`, `البريد: ${v.email}`, `المشروع: ${v.projectName}`, v.projectLocation && `موقع المشروع: ${v.projectLocation}`,
    `نوع المشروع: ${lab(PROJECT_TYPES, v.projectType, 'ar')}`, `نوع التعاون: ${lab(COOPERATION_TYPES, v.cooperation, 'ar')}`, `نطاق الأعمال: ${v.scope}`, v.budget && `الميزانية: ${v.budget}`,
    v.startDate && `بدء التنفيذ: ${v.startDate}`, v.deliveryDate && `التسليم: ${v.deliveryDate}`, `الوصف: ${detailsFull}`].filter(Boolean).join('\n') : detailsFull;

  const base = { id: quoteId, name: v.name, phone, city, service_id: svc?.id ?? null, details: compatDetails };
  const full = { id: quoteId, name: v.name, phone, city, service_id: svc?.id ?? null, details: detailsFull, service_other: !isCo && v.service === 'other' ? v.serviceOther : '', type,
    company_name: v.companyName, contact_person: v.contact, job_title: v.jobTitle, email: v.email, project_name: v.projectName, project_location: v.projectLocation, project_type: v.projectType,
    scope: v.scope, cooperation_type: v.cooperation, budget: v.budget, start_date: v.startDate, delivery_date: v.deliveryDate, preferred_contact: v.preferred, consent_at: new Date().toISOString() };
  const columnErr = (e) => /column|PGRST204|42703|schema cache/i.test(`${e?.code || ''} ${e?.message || ''}`);

  try {
    // المحاولة الأولى: بالأعمدة الحديثة. إن كان الجدول قديمًا نرجع للأعمدة الأساسية فقط (كل البيانات تُدمج في «التفاصيل»).
    let ref = null;
    let ins = await db.from('quotes').insert(full).select('number').single();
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
      const path = `${quoteId}/${globalThis.crypto.randomUUID()}.${c.ext}`;
      const up = await db.storage.from('quote-files').upload(path, new Blob([c.buf], { type: c.mime }), { contentType: c.mime, upsert: false });
      if (up.error) throw up.error;
      uploaded.push(path);
      const fi = await db.from('quote_files').insert({ quote_id: quoteId, path, name: c.name, size: c.buf.length, mime: c.mime });
      if (fi.error) throw fi.error;
    }
    // لا نرد بنجاح (ولا نعطي رابط واتساب) إلا بعد حفظ الطلب والمرفقات فعليًا.
    const adminLink = `${company.siteUrl.replace(/\/$/, '')}/admin/quotes?open=${quoteId}`;
    const waUrl = isCo
      ? buildCompanyWhatsappUrl({ base: company.whatsappUrl, number: ref, companyName: v.companyName, contact: v.contact, jobTitle: v.jobTitle, phone, email: v.email, projectName: v.projectName, city,
          projectType: lab(PROJECT_TYPES, v.projectType, 'ar'), cooperation: lab(COOPERATION_TYPES, v.cooperation, 'ar'), scope: v.scope, discount, fileCount: checked.length, adminLink })
      : buildWhatsappUrl({ base: company.whatsappUrl, number: ref, name: v.name, phone, city, service: serviceLabel, details: v.details, discount, fileCount: checked.length, adminLink });
    // إشعار البريد في الخلفية: لا يعطّل الحفظ ولا يفشل الطلب إن لم تُضف المفاتيح.
    const rows = isCo
      ? [['نوع الطلب', 'شركة / مشروع'], ['رقم الطلب', ref], ['الشركة', v.companyName], ['مسؤول التواصل', `${v.contact}${v.jobTitle ? ` (${v.jobTitle})` : ''}`], ['الهاتف', phone], ['البريد', v.email], ['المشروع', v.projectName],
         ['موقع المشروع', v.projectLocation], ['المدينة', city], ['نوع المشروع', lab(PROJECT_TYPES, v.projectType, 'ar')], ['نوع التعاون', lab(COOPERATION_TYPES, v.cooperation, 'ar')], ['نطاق الأعمال', v.scope],
         ['الميزانية', v.budget], ['بدء التنفيذ', v.startDate], ['التسليم', v.deliveryDate], ['الوصف', v.details], ['ملاحظات', v.notes], ['كود الخصم', discount], ['المرفقات', checked.length ? `${checked.length} ملف` : '']]
      : [['نوع الطلب', 'فرد'], ['رقم الطلب', ref], ['الاسم', v.name], ['الهاتف', phone], ['المدينة', city], ['الخدمة', serviceLabel], ['التفاصيل', v.details], ['كود الخصم', discount], ['المرفقات', checked.length ? `${checked.length} ملف` : '']];
    await background(notifyAdmin({ ref, name: isCo ? v.companyName : v.name, title: isCo ? 'طلب شركة/مشروع جديد' : 'طلب عرض سعر جديد', rows, adminLink }));
    return NextResponse.json({ ok: true, number: ref, waUrl });
  } catch (e) {
    console.error('[quote] فشل الحفظ:', e?.message || e);
    await rollback().catch(() => {});
    return fail(f.errServer, 500, String(e?.message || e), uploaded.length || filesPhase ? 'STORAGE' : classify(e));
  }
}
