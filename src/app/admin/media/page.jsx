'use client';

import { useEffect, useState } from 'react';
import { supabase, publicUrl } from '@/lib/supabase';
const st = { published: 'منشور', draft: 'مسودة', hidden: 'مخفي' };
export default function Media() {
  const [rows, setRows] = useState([]); const [q, setQ] = useState(''); const [msg, setMsg] = useState('');
  const load = async () => {
    const { data, error } = await supabase.from('project_images').select('id,path,thumb_path,alt_ar,is_cover,project_id,projects(title_ar,title_en,status)').order('created_at', { ascending: false });
    if (error) setMsg(error.message); else setRows(data);
  };
  useEffect(() => { load(); }, []);
  const shown = rows.filter((r) => !q || `${r.alt_ar} ${r.projects?.title_ar} ${r.projects?.title_en}`.toLowerCase().includes(q.toLowerCase()));
  const del = async (r) => {
    const pub = r.projects?.status === 'published';
    const warn = pub ? `تحذير: هذه الصورة تُستخدم في مشروع منشور «${r.projects.title_ar || r.projects.title_en}»${r.is_cover ? ' وهي صورته الرئيسية' : ''}، وستختفي من الموقع والتطبيق. ` : '';
    if (!confirm(`${warn}حذف الصورة نهائيًا؟`)) return;
    const d = await supabase.from('project_images').delete().eq('id', r.id);
    if (d.error) { setMsg('فشل الحذف: ' + d.error.message); return; }
    await supabase.storage.from('media').remove([r.path, r.thumb_path].filter(Boolean));
    setMsg('تم حذف الصورة.'); load();
  };
  return (
    <>
      <h2>إدارة الصور</h2>
      <p>كل صور المشاريع مع المشروع الذي يستخدم كل صورة. لإضافة صور جديدة افتحي المشروع من «إدارة المشاريع».</p>
      <input placeholder="بحث باسم المشروع أو النص البديل" value={q} onChange={(e) => setQ(e.target.value)} />
      {msg && <div className="msg ok">{msg}</div>}
      <div className="imgs" style={{ marginTop: 14 }}>
        {shown.length === 0 && <div className="card">لا توجد صور بعد.</div>}
        {shown.map((r) => (
          <div className="imgc" key={r.id}>
            <img src={publicUrl(r.thumb_path || r.path)} alt={r.alt_ar} loading="lazy" />
            <p><b>{r.projects?.title_ar || r.projects?.title_en || '—'}</b><br /><span className={`pill ${r.projects?.status}`}>{st[r.projects?.status]}</span>{r.is_cover && ' ★ رئيسية'}</p>
            <div className="acts">
              <button className="btn sm light" onClick={() => { navigator.clipboard.writeText(publicUrl(r.path)); setMsg('تم نسخ رابط الصورة.'); }}>نسخ الرابط</button>
              <button className="btn sm red" onClick={() => del(r)}>حذف</button>
            </div>
          </div>))}
      </div>
    </>
  );
}
