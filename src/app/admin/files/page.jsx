'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { FILE_KINDS, lab } from '@/config/taxonomy';
import { fileUrl } from '@/lib/supabase';

const OK_EXT = ['pdf', 'xlsx', 'xls', 'docx', 'doc', 'jpg', 'jpeg', 'png', 'webp'];
const slug = (n) => n.toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '').slice(-60) || 'file';
// إدارة الملف التعريفي وملفات التأهيل الفني: رفع واستبدال وحذف وإظهار/إخفاء، دون تعديل كود.
export default function Files() {
  const [rows, setRows] = useState([]); const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false);
  const [nw, setNw] = useState({ kind: 'profile', lang: 'ar', title_ar: '', title_en: '', description_ar: '', description_en: '' }); const [file, setFile] = useState(null);
  const ok = (e, t) => setMsg(e ? { bad: true, t: 'فشل: ' + e.message } : { t });
  const load = async () => { const { data, error } = await supabase.from('company_files').select('*').order('kind').order('sort_order').order('created_at', { ascending: false }); if (error) ok(error); setRows(data || []); };
  useEffect(() => { load(); }, []);
  const checkFile = (f) => { const ext = f.name.split('.').pop().toLowerCase(); if (!OK_EXT.includes(ext)) return 'نوع الملف غير مسموح (PDF وWord وExcel وصور فقط).'; if (f.size > 25 * 1024 * 1024) return 'الحجم الأقصى 25 ميجابايت.'; return null; };
  const upload = async (f, kind) => { const path = `${kind}/${crypto.randomUUID().slice(0, 8)}-${slug(f.name)}`; const { error } = await supabase.storage.from('company-files').upload(path, f, { contentType: f.type || undefined }); if (error) throw error; return path; };
  const add = async () => {
    if (!file) return ok({ message: 'اختاري ملفًا.' }); if (!nw.title_ar.trim() && !nw.title_en.trim()) return ok({ message: 'اكتبي عنوان الملف.' });
    const bad = checkFile(file); if (bad) return ok({ message: bad });
    setBusy(true);
    try { const path = await upload(file, nw.kind); const { error } = await supabase.from('company_files').insert({ ...nw, path, size: file.size, visible: true, sort_order: rows.length + 1 });
      if (error) { await supabase.storage.from('company-files').remove([path]); throw error; }
      ok(null, 'تم رفع الملف ونشره في صفحة «الملف التعريفي والتأهيل الفني».'); setFile(null); setNw({ ...nw, title_ar: '', title_en: '', description_ar: '', description_en: '' }); load(); } catch (e) { ok(e); }
    setBusy(false);
  };
  const replace = async (r, f) => {
    if (!f) return; const bad = checkFile(f); if (bad) return ok({ message: bad });
    try { const path = await upload(f, r.kind); const { error } = await supabase.from('company_files').update({ path, size: f.size }).eq('id', r.id); if (error) throw error; await supabase.storage.from('company-files').remove([r.path]); ok(null, 'تم استبدال الملف.'); load(); } catch (e) { ok(e); }
  };
  const toggle = async (r) => { const { error } = await supabase.from('company_files').update({ visible: !r.visible }).eq('id', r.id); ok(error, r.visible ? 'تم الإخفاء.' : 'تم الإظهار.'); load(); };
  const save = async (r) => { const { error } = await supabase.from('company_files').update({ title_ar: r.title_ar, title_en: r.title_en, description_ar: r.description_ar, description_en: r.description_en, lang: r.lang, kind: r.kind, sort_order: r.sort_order }).eq('id', r.id); ok(error, 'تم الحفظ.'); };
  const del = async (r) => { if (!confirm(`حذف «${r.title_ar || r.title_en}» نهائيًا؟`)) return; await supabase.storage.from('company-files').remove([r.path]); const { error } = await supabase.from('company_files').delete().eq('id', r.id); ok(error, 'تم الحذف.'); load(); };
  const edit = (id, p) => setRows(rows.map((r) => (r.id === id ? { ...r, ...p } : r)));
  return (
    <>
      <h2>الملفات: الملف التعريفي والتأهيل الفني</h2>
      <p><small>الملفات المرفوعة هنا عامة (يستطيع أي زائر تحميلها)، فلا ترفعي مخططات أو مستندات سرية. لا ترفعي شهادة أو اعتمادًا إلا إذا كان موجودًا وساريًا فعلًا.</small></p>
      {msg && <div className={`msg ${msg.bad ? 'bad' : 'ok'}`}>{msg.t}</div>}
      <div className="card"><h3>رفع ملف جديد</h3>
        <div className="row2"><div><label>النوع</label><select value={nw.kind} onChange={(e) => setNw({ ...nw, kind: e.target.value })}>{FILE_KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <div><label>اللغة</label><select value={nw.lang} onChange={(e) => setNw({ ...nw, lang: e.target.value })}><option value="ar">العربية</option><option value="en">English</option><option value="both">عربي / English</option></select></div>
          <div><label>العنوان (عربي)</label><input value={nw.title_ar} onChange={(e) => setNw({ ...nw, title_ar: e.target.value })} /></div><div><label>Title (English)</label><input dir="ltr" value={nw.title_en} onChange={(e) => setNw({ ...nw, title_en: e.target.value })} /></div>
          <div><label>وصف (عربي)</label><input value={nw.description_ar} onChange={(e) => setNw({ ...nw, description_ar: e.target.value })} /></div><div><label>Description (English)</label><input dir="ltr" value={nw.description_en} onChange={(e) => setNw({ ...nw, description_en: e.target.value })} /></div></div>
        <label>الملف (PDF/Word/Excel/صورة، حتى 25 ميجابايت)</label><input type="file" accept=".pdf,.xlsx,.xls,.docx,.doc,.jpg,.jpeg,.png,.webp" onChange={(e) => setFile(e.target.files[0] || null)} />
        <div className="acts"><button className="btn" disabled={busy} onClick={add}>{busy ? 'جارٍ الرفع…' : 'رفع ونشر'}</button></div></div>
      {rows.length === 0 && <div className="card">لا توجد ملفات بعد.</div>}
      {rows.map((r) => (
        <details key={r.id} className="card"><summary><b>{r.title_ar || r.title_en}</b> <span className="pillst">{lab(FILE_KINDS, r.kind, 'ar')}</span> <span className={`pill ${r.visible ? 'published' : 'hidden'}`}>{r.visible ? 'منشور' : 'مخفي'}</span></summary>
          <div className="row2"><div><label>العنوان (عربي)</label><input value={r.title_ar} onChange={(e) => edit(r.id, { title_ar: e.target.value })} /></div><div><label>Title (English)</label><input dir="ltr" value={r.title_en} onChange={(e) => edit(r.id, { title_en: e.target.value })} /></div>
            <div><label>وصف (عربي)</label><input value={r.description_ar} onChange={(e) => edit(r.id, { description_ar: e.target.value })} /></div><div><label>Description (English)</label><input dir="ltr" value={r.description_en} onChange={(e) => edit(r.id, { description_en: e.target.value })} /></div>
            <div><label>النوع</label><select value={r.kind} onChange={(e) => edit(r.id, { kind: e.target.value })}>{FILE_KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
            <div><label>اللغة</label><select value={r.lang} onChange={(e) => edit(r.id, { lang: e.target.value })}><option value="ar">العربية</option><option value="en">English</option><option value="both">عربي / English</option></select></div></div>
          <p><a href={fileUrl('company-files', r.path)} target="_blank" rel="noopener" style={{ textDecoration: 'underline' }}>فتح الملف الحالي</a> <small>({Math.round((r.size || 0) / 1024)} ك.ب)</small></p>
          <label>استبدال الملف</label><input type="file" accept=".pdf,.xlsx,.xls,.docx,.doc,.jpg,.jpeg,.png,.webp" onChange={(e) => { replace(r, e.target.files[0]); e.target.value = ''; }} />
          <div className="acts"><button className="btn" onClick={() => save(r)}>حفظ</button><button className="btn light" onClick={() => toggle(r)}>{r.visible ? 'إخفاء' : 'إظهار'}</button><button className="btn sm red" onClick={() => del(r)}>حذف</button></div></details>))}
    </>
  );
}
