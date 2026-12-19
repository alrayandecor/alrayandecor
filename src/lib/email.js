// إشعار بريد للإدارة عبر Resend. لا يعطّل حفظ الطلب أبدًا: أي فشل أو غياب للمفاتيح يُتجاهل بأمان.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function notifyAdmin(q) {
  const key = process.env.RESEND_API_KEY, to = process.env.ADMIN_EMAIL;
  if (!key || !to) return { skipped: true };
  const base = process.env.RESEND_API_URL || 'https://api.resend.com';
  const from = process.env.RESEND_FROM || 'الريان للأثاث <onboarding@resend.dev>';
  const rows = [['رقم الطلب', q.ref], ['الاسم', q.name], ['الهاتف', q.phone], ['المدينة', q.city], ['الخدمة', q.service], ['كود الخصم', q.discount || '—'], ['المرفقات', q.fileCount ? `${q.fileCount} ملف` : 'لا يوجد'], ['التفاصيل', q.details]];
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n') + `\n\nافتحي الطلب في لوحة التحكم:\n${q.adminLink}`;
  const html = `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;line-height:1.8"><h2>طلب عرض سعر جديد #${esc(q.ref)}</h2><table cellpadding="6" style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td style="white-space:pre-wrap">${esc(v)}</td></tr>`).join('')}</table><p><a href="${esc(q.adminLink)}">فتح الطلب في لوحة التحكم</a></p></div>`;
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 4000);
  try {
    const r = await fetch(`${base}/emails`, { method: 'POST', signal: ctl.signal, headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: to.split(',').map((x) => x.trim()).filter(Boolean), subject: `طلب عرض سعر جديد #${q.ref} - ${q.name}`, html, text }) });
    if (!r.ok) console.error('[email] Resend رفض الإرسال:', r.status);
    return { ok: r.ok };
  } catch (e) { console.error('[email] تعذّر الإرسال:', e?.message); return { ok: false }; }
  finally { clearTimeout(timer); }
}

// تشغيل في الخلفية: على Cloudflare نستخدم waitUntil، وإلا ننتظر بحد أقصى قصير. لا يرمي أخطاء أبدًا.
export function background(promise) {
  const ctx = globalThis[Symbol.for('__cloudflare-context__')]?.ctx;
  const safe = Promise.resolve(promise).catch(() => {});
  if (ctx?.waitUntil) { ctx.waitUntil(safe); return Promise.resolve(); }
  return Promise.race([safe, new Promise((r) => setTimeout(r, 4500))]);
}
