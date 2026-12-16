'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import SingleImage from '@/components/SingleImage';
export default function Services() {
  const [rows, setRows] = useState([]); const [msg, setMsg] = useState({});
  useEffect(() => { supabase.from('services').select('*').order('sort_order').then(({ data }) => setRows(data || [])); }, []);
  const edit = (id, patch) => setRows(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const lines = (s) => s.split('\n');
  const clean = (a) => a.map((x) => x.trim()).filter(Boolean);
  const save = async (r) => {
    const { error } = await supabase.from('services').update({ title_ar: r.title_ar, title_en: r.title_en, short_ar: r.short_ar, short_en: r.short_en,
      summary_ar: r.summary_ar, summary_en: r.summary_en, items_ar: clean(r.items_ar), items_en: clean(r.items_en), image_path: r.image_path }).eq('id', r.id);
    setMsg({ ...msg, [r.id]: error ? { bad: true, t: 'فشل الحفظ: ' + error.message } : { t: 'تم الحفظ.' } });
  };
  return (
    <>
      <h2>إدارة الخدمات</h2>
      <p>الخدمات السبع وترتيبها ثابتة ولا تُحذف من هنا. يمكنك تعديل النصوص والصور فقط.</p>
      {rows.map((r) => (
        <details key={r.id} className="card">
          <summary><b>{r.sort_order}. {r.title_ar}</b> <small dir="ltr">/services/{r.slug}</small></summary>
          <div className="cols">
            <div><label>العنوان (عربي)</label><input value={r.title_ar} onChange={(e) => edit(r.id, { title_ar: e.target.value })} /></div>
            <div><label>Title (English)</label><input dir="ltr" value={r.title_en} onChange={(e) => edit(r.id, { title_en: e.target.value })} /></div>
            <div><label>اسم التصنيف في المعرض (عربي)</label><input value={r.short_ar} onChange={(e) => edit(r.id, { short_ar: e.target.value })} /></div>
            <div><label>Gallery label (English)</label><input dir="ltr" value={r.short_en} onChange={(e) => edit(r.id, { short_en: e.target.value })} /></div>
            <div><label>الوصف المختصر (عربي)</label><textarea value={r.summary_ar} onChange={(e) => edit(r.id, { summary_ar: e.target.value })} /></div>
            <div><label>Summary (English)</label><textarea dir="ltr" value={r.summary_en} onChange={(e) => edit(r.id, { summary_en: e.target.value })} /></div>
            <div><label>الخدمات الفرعية (سطر لكل بند)</label><textarea value={r.items_ar.join('\n')} onChange={(e) => edit(r.id, { items_ar: lines(e.target.value) })} /></div>
            <div><label>Sub-services (one per line)</label><textarea dir="ltr" value={r.items_en.join('\n')} onChange={(e) => edit(r.id, { items_en: lines(e.target.value) })} /></div>
          </div>
          <label>صورة الخدمة</label>
          <SingleImage path={r.image_path} folder="services" onChange={async (np) => { edit(r.id, { image_path: np }); await supabase.from('services').update({ image_path: np }).eq('id', r.id); }} />
          {msg[r.id] && <div className={`msg ${msg[r.id].bad ? 'bad' : 'ok'}`}>{msg[r.id].t}</div>}
          <div className="acts"><button className="btn" onClick={() => save(r)}>حفظ الخدمة</button></div>
        </details>))}
    </>
  );
}
