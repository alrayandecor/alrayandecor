'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import SingleImage from '@/components/SingleImage';

// إدارة الخدمات: إضافة، تعديل، إخفاء/إظهار، ترتيب، حذف (الحذف مرفوض إن كانت عليها مشاريع).
export default function Services() {
  const [rows, setRows] = useState([]); const [msg, setMsg] = useState({}); const [top, setTop] = useState(null); const [nw, setNw] = useState({ title_ar: '', title_en: '', slug: '' });
  const load = async () => { const { data, error } = await supabase.from('services').select('*').order('sort_order'); if (error) setTop({ bad: true, t: error.message }); setRows(data || []); };
  useEffect(() => { load(); }, []);
  const edit = (id, patch) => setRows(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const lines = (s) => s.split('\n'); const clean = (a) => a.map((x) => x.trim()).filter(Boolean);
  const save = async (r) => {
    const { error } = await supabase.from('services').update({ title_ar: r.title_ar, title_en: r.title_en, short_ar: r.short_ar, short_en: r.short_en, summary_ar: r.summary_ar, summary_en: r.summary_en,
      items_ar: clean(r.items_ar), items_en: clean(r.items_en), image_path: r.image_path, visible: r.visible }).eq('id', r.id);
    setMsg({ ...msg, [r.id]: error ? { bad: true, t: 'فشل الحفظ: ' + error.message } : { t: 'تم الحفظ.' } });
  };
  const move = async (i, d) => { const a = rows[i], b = rows[i + d]; if (!b) return; await supabase.from('services').update({ sort_order: b.sort_order }).eq('id', a.id); await supabase.from('services').update({ sort_order: a.sort_order }).eq('id', b.id); load(); };
  const toggle = async (r) => { const { error } = await supabase.from('services').update({ visible: !r.visible }).eq('id', r.id); setTop(error ? { bad: true, t: error.message } : { t: r.visible ? 'تم إخفاء الخدمة من الموقع.' : 'تم إظهار الخدمة.' }); load(); };
  const del = async (r) => {
    if (!confirm(`حذف الخدمة «${r.title_ar}» نهائيًا؟ (إن كانت عليها أعمال سيُرفض الحذف، فاخفِها بدلًا من ذلك)`)) return;
    const { error } = await supabase.from('services').delete().eq('id', r.id);
    setTop(error ? { bad: true, t: /foreign key|violates/i.test(error.message) ? 'لا يمكن الحذف: توجد أعمال مرتبطة بهذه الخدمة. أخفِ الخدمة أو انقلي أعمالها أولًا.' : error.message } : { t: 'تم حذف الخدمة.' }); load();
  };
  const add = async () => {
    if (!nw.title_ar.trim()) return setTop({ bad: true, t: 'اكتبي اسم الخدمة بالعربية.' });
    const slug = (nw.slug.trim() || `service-${crypto.randomUUID().slice(0, 6)}`).toLowerCase();
    if (!/^[a-z0-9-]{3,60}$/.test(slug)) return setTop({ bad: true, t: 'الرابط (slug) بالإنجليزية: حروف صغيرة وأرقام وشرطة فقط.' });
    const { error } = await supabase.from('services').insert({ slug, sort_order: (rows[rows.length - 1]?.sort_order || 0) + 1, title_ar: nw.title_ar, title_en: nw.title_en || nw.title_ar, short_ar: nw.title_ar, short_en: nw.title_en || nw.title_ar, visible: false });
    setTop(error ? { bad: true, t: 'فشل: ' + error.message } : { t: 'تمت إضافة الخدمة (مخفية). أكملي نصوصها وصورتها ثم أظهريها.' }); if (!error) { setNw({ title_ar: '', title_en: '', slug: '' }); load(); }
  };
  return (
    <>
      <h2>إدارة الخدمات</h2>
      {top && <div className={`msg ${top.bad ? 'bad' : 'ok'}`}>{top.t}</div>}
      <div className="card"><h3>إضافة خدمة</h3>
        <div className="row2"><div><label>الاسم (عربي)</label><input value={nw.title_ar} onChange={(e) => setNw({ ...nw, title_ar: e.target.value })} /></div><div><label>Name (English)</label><input dir="ltr" value={nw.title_en} onChange={(e) => setNw({ ...nw, title_en: e.target.value })} /></div></div>
        <label>الرابط slug (اختياري، بالإنجليزية، لا يتغير بعد الإنشاء)</label><input dir="ltr" value={nw.slug} onChange={(e) => setNw({ ...nw, slug: e.target.value })} placeholder="مثال: office-furniture" />
        <div className="acts"><button className="btn" onClick={add}>إضافة</button></div></div>
      {rows.map((r, i) => (
        <details key={r.id} className="card">
          <summary><b>{i + 1}. {r.title_ar}</b> {r.is_other && <span className="pillst">خيار «أخرى»</span>} <span className={`pill ${r.visible === false ? 'hidden' : 'published'}`}>{r.visible === false ? 'مخفية' : 'ظاهرة'}</span> <small dir="ltr">/services/{r.slug}</small></summary>
          <div className="row2">
            <div><label>العنوان (عربي)</label><input value={r.title_ar} onChange={(e) => edit(r.id, { title_ar: e.target.value })} /></div><div><label>Title (English)</label><input dir="ltr" value={r.title_en} onChange={(e) => edit(r.id, { title_en: e.target.value })} /></div>
            <div><label>اسم التصنيف (عربي)</label><input value={r.short_ar} onChange={(e) => edit(r.id, { short_ar: e.target.value })} /></div><div><label>Label (English)</label><input dir="ltr" value={r.short_en} onChange={(e) => edit(r.id, { short_en: e.target.value })} /></div>
            <div><label>الوصف المختصر (عربي)</label><textarea value={r.summary_ar} onChange={(e) => edit(r.id, { summary_ar: e.target.value })} /></div><div><label>Summary (English)</label><textarea dir="ltr" value={r.summary_en} onChange={(e) => edit(r.id, { summary_en: e.target.value })} /></div>
            <div><label>الخدمات الفرعية (سطر لكل بند)</label><textarea value={(r.items_ar || []).join('\n')} onChange={(e) => edit(r.id, { items_ar: lines(e.target.value) })} /></div><div><label>Sub-services (one per line)</label><textarea dir="ltr" value={(r.items_en || []).join('\n')} onChange={(e) => edit(r.id, { items_en: lines(e.target.value) })} /></div></div>
          <label>صورة الخدمة</label>
          <SingleImage path={r.image_path} folder="services" onChange={async (np) => { edit(r.id, { image_path: np }); await supabase.from('services').update({ image_path: np }).eq('id', r.id); }} />
          {msg[r.id] && <div className={`msg ${msg[r.id].bad ? 'bad' : 'ok'}`}>{msg[r.id].t}</div>}
          <div className="acts"><button className="btn" onClick={() => save(r)}>حفظ</button><button className="btn light" onClick={() => toggle(r)}>{r.visible === false ? 'إظهار' : 'إخفاء'}</button>
            <button className="btn sm light" onClick={() => move(i, -1)}>▲</button><button className="btn sm light" onClick={() => move(i, 1)}>▼</button><button className="btn sm red" onClick={() => del(r)}>حذف</button></div>
        </details>))}
    </>
  );
}
