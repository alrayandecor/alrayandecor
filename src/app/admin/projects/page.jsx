'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase, publicUrl } from '@/lib/supabase';
const label = { published: 'منشور', draft: 'مسودة', hidden: 'مخفي' };
export default function Projects() {
  const [rows, setRows] = useState([]); const [services, setServices] = useState([]);
  const [q, setQ] = useState(''); const [sv, setSv] = useState(''); const [msg, setMsg] = useState('');
  const load = async () => {
    const { data: sd } = await supabase.from('services').select('id,title_ar').order('sort_order'); setServices(sd || []);
    const { data, error } = await supabase.from('projects').select('id,title_ar,title_en,status,created_at,sort_order,service_id,project_images(path,thumb_path,is_cover)').order('sort_order').order('created_at', { ascending: false });
    if (error) setMsg('تعذّر تحميل المشاريع: ' + error.message); else setRows(data);
  };
  useEffect(() => { load(); }, []);
  const svName = (id) => services.find((s) => s.id === id)?.title_ar || '';
  const shown = rows.filter((r) => (!sv || r.service_id === sv) && (!q || (r.title_ar + r.title_en).toLowerCase().includes(q.toLowerCase())));
  const setStatus = async (r, status) => {
    const { error } = await supabase.from('projects').update({ status }).eq('id', r.id);
    setMsg(error ? 'فشل التحديث: ' + error.message : 'تم التحديث.'); load();
  };
  const move = async (r, d) => {
    const { error } = await supabase.from('projects').update({ sort_order: r.sort_order + d }).eq('id', r.id);
    if (error) setMsg(error.message); load();
  };
  const del = async (r) => {
    const warn = r.status === 'published' ? 'هذا المشروع منشور حاليًا وسيختفي من الموقع والتطبيق نهائيًا مع كل صوره. ' : '';
    if (!confirm(`${warn}حذف المشروع «${r.title_ar || r.title_en}» نهائيًا؟ لا يمكن التراجع. (للإخفاء فقط اختاري «إخفاء»).`)) return;
    const paths = r.project_images.flatMap((i) => [i.path, i.thumb_path]).filter(Boolean);
    if (paths.length) await supabase.storage.from('media').remove(paths);
    const { error } = await supabase.from('projects').delete().eq('id', r.id);
    setMsg(error ? 'فشل الحذف: ' + error.message : 'تم حذف المشروع وصوره.'); load();
  };
  return (
    <>
      <h2>إدارة المشاريع</h2>
      <div className="acts"><Link className="btn" href="/admin/projects/edit">إضافة مشروع جديد</Link></div>
      <div className="cols">
        <input placeholder="بحث باسم المشروع" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={sv} onChange={(e) => setSv(e.target.value)}><option value="">كل الخدمات</option>{services.map((s) => <option key={s.id} value={s.id}>{s.title_ar}</option>)}</select>
      </div>
      {msg && <div className="msg ok">{msg}</div>}
      <div className="tbl" style={{ marginTop: 14 }}>
        {shown.length === 0 && <div className="card">لا توجد مشاريع بعد. اضغطي «إضافة مشروع جديد» لتبدئي.</div>}
        {shown.map((r) => {
          const cover = r.project_images.find((i) => i.is_cover) || r.project_images[0];
          return (
            <div className="item" key={r.id}>
              {cover ? <img src={publicUrl(cover.thumb_path || cover.path)} alt="" /> : <div className="nothumb" />}
              <div className="grow">
                <b>{r.title_ar || r.title_en || '(بدون اسم)'}</b><br />
                <small>{svName(r.service_id)} · {new Date(r.created_at).toLocaleDateString('ar-SA')}</small><br />
                <span className={`pill ${r.status}`}>{label[r.status]}</span>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end', maxWidth: 360 }}>
                <Link className="btn sm light" href={`/admin/projects/edit?id=${r.id}`}>تعديل</Link>
                {r.status !== 'published' && <button className="btn sm" onClick={() => setStatus(r, 'published')}>نشر</button>}
                {r.status === 'published' && <button className="btn sm light" onClick={() => setStatus(r, 'hidden')}>إخفاء</button>}
                <button className="btn sm light" onClick={() => move(r, -1)} aria-label="أعلى">▲</button>
                <button className="btn sm light" onClick={() => move(r, 1)} aria-label="أسفل">▼</button>
                <button className="btn sm red" onClick={() => del(r)}>حذف</button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
