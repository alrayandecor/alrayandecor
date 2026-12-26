'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
export default function Backup() {
  const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true); setMsg(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const r = await fetch('/api/admin/export', { headers: { Authorization: `Bearer ${session?.access_token}` } });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).reason || r.status);
      const blob = await r.blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `alrayan-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
      setMsg({ t: 'تم تنزيل النسخة. احفظيها في مكان آمن خارج الموقع (Google Drive مثلًا).' });
    } catch (e) { setMsg({ bad: true, t: 'تعذّر التصدير: ' + e.message }); }
    setBusy(false);
  };
  return (
    <>
      <h2>النسخ الاحتياطي والتصدير</h2>
      {msg && <div className={`msg ${msg.bad ? 'bad' : 'ok'}`}>{msg.t}</div>}
      <div className="card"><h3>نسخة من بيانات الجداول (JSON)</h3>
        <p>تشمل: الخدمات، المعرض، الشركاء، المشاريع، الملفات، النصوص، الطلبات وCRM والمتابعات. <b>لا تشمل ملفات الصور والمستندات</b> نفسها (انظر أدناه).</p>
        <div className="acts"><button className="btn" onClick={run} disabled={busy}>{busy ? 'جارٍ التصدير…' : 'تنزيل نسخة احتياطية الآن'}</button></div></div>
      <div className="card"><h3>نسخ الملفات والبيانات معًا (من جهازك)</h3>
        <p>من مجلد المشروع: <code dir="ltr">node scripts/backup.mjs</code> ينزّل كل الجداول وكل ملفات التخزين إلى مجلد <code dir="ltr">backups/</code> (يحتاج ملف .env.local). والاستعادة: <code dir="ltr">node scripts/restore.mjs backups/اسم-المجلد</code>. التفاصيل في <code>docs/HANDOVER.md</code>.</p>
        <p><b>مهم:</b> لا يوجد نسخ احتياطي تلقائي مفعّل افتراضيًا على الخطة المجانية في Supabase. كرري النسخ يدويًا (أسبوعيًا مثلًا) أو فعّلي الجدولة عبر GitHub Actions (<code>.github/workflows/backup.yml</code>) بعد إضافة الأسرار.</p></div>
    </>
  );
}
