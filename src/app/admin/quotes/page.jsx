'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
const ST = { new: 'جديد', contacted: 'تم التواصل', in_progress: 'قيد التنفيذ أو المتابعة', completed: 'مكتمل', archived: 'مؤرشف' };
export default function Quotes() {
  const [rows, setRows] = useState([]); const [f, setF] = useState(''); const [q, setQ] = useState('');
  const [open, setOpen] = useState(null); const [links, setLinks] = useState({}); const [msg, setMsg] = useState('');
  const load = async () => {
    const { data, error } = await supabase.from('quotes').select('*, services(title_ar), quote_files(*)').order('created_at', { ascending: false });
    if (error) setMsg('تعذّر تحميل الطلبات: ' + error.message); else setRows(data);
  };
  useEffect(() => { load(); }, []);
  useEffect(() => { // رابط واتساب يفتح الطلب مباشرة: /admin/quotes?open=<id>
    const id = new URLSearchParams(window.location.search).get('open');
    const r = id && rows.find((x) => x.id === id);
    if (r && open !== id) show(r);
  }, [rows]);
  const shown = rows.filter((r) => (!f || r.status === f) && (!q || `${r.number ?? ''}${r.id}${r.name}${r.phone}${r.city}${r.details}`.includes(q.replace('#', ''))));
  const upd = async (r, patch) => {
    const { error } = await supabase.from('quotes').update(patch).eq('id', r.id);
    setMsg(error ? 'فشل التحديث: ' + error.message : 'تم الحفظ.');
    setRows(rows.map((x) => (x.id === r.id ? { ...x, ...patch } : x)));
  };
  const show = async (r) => {
    setOpen(open === r.id ? null : r.id);
    const out = {};
    for (const fl of r.quote_files) { const { data } = await supabase.storage.from('quote-files').createSignedUrl(fl.path, 600); if (data) out[fl.id] = data.signedUrl; }
    setLinks((l) => ({ ...l, ...out }));
  };
  const csv = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const head = ['رقم الطلب', 'التاريخ', 'الاسم', 'الهاتف', 'المدينة', 'الخدمة', 'التفاصيل', 'الحالة', 'ملاحظات', 'عدد المرفقات'];
    const lines = shown.map((r) => [r.number ?? String(r.id).slice(0, 8), new Date(r.created_at).toLocaleString('ar-SA'), r.name, r.phone, r.city, r.services?.title_ar || `أخرى: ${r.service_other || ''}`, r.details, ST[r.status], r.internal_notes, r.quote_files.length].map(esc).join(','));
    const blob = new Blob(['\ufeff' + [head.map(esc).join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'alrayan-quotes.csv'; a.click();
  };
  return (
    <>
      <h2>طلبات العملاء</h2>
      <div className="cols">
        <input placeholder="بحث بالاسم أو الهاتف أو المدينة" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={f} onChange={(e) => setF(e.target.value)}><option value="">كل الحالات</option>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </div>
      <div className="acts"><button className="btn light sm" onClick={csv}>تصدير CSV</button></div>
      {msg && <div className="msg ok">{msg}</div>}
      <div className="tbl">
        {shown.length === 0 && <div className="card">لا توجد طلبات.</div>}
        {shown.map((r) => (
          <div className="card" key={r.id} style={{ margin: 0 }}>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center' }}>
              <div><b>#{r.number ?? String(r.id).slice(0, 8).toUpperCase()} · {r.name}</b> · <span dir="ltr">{r.phone}</span> · {r.city}<br /><small>{r.services?.title_ar || `أخرى: ${r.service_other || '—'}`} · {new Date(r.created_at).toLocaleString('ar-SA')}</small></div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <select style={{ width: 200 }} value={r.status} onChange={(e) => upd(r, { status: e.target.value })}>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                <button className="btn sm light" onClick={() => show(r)}>{open === r.id ? 'إغلاق' : 'التفاصيل'}</button>
              </div>
            </div>
            {open === r.id && (
              <div style={{ marginTop: 12 }}>
                <p style={{ whiteSpace: 'pre-wrap' }}>{r.details}</p>
                <div className="acts">
                  <a className="btn sm" href={`tel:${r.phone}`}>اتصال</a>
                  <a className="btn sm light" target="_blank" rel="noopener" href={`https://wa.me/${r.phone.replace(/\D/g, '')}`}>واتساب</a>
                </div>
                {r.quote_files.length > 0 && <><b>المرفقات</b><ul>{r.quote_files.map((fl) => (
                  <li key={fl.id}>{links[fl.id] ? <a href={links[fl.id]} target="_blank" rel="noopener" style={{ textDecoration: 'underline' }}>{fl.name}</a> : fl.name} <small>({Math.round(fl.size / 1024)} ك.ب)</small></li>))}</ul></>}
                <label>ملاحظات داخلية</label>
                <textarea defaultValue={r.internal_notes} onBlur={(e) => e.target.value !== r.internal_notes && upd(r, { internal_notes: e.target.value })} />
              </div>)}
          </div>))}
      </div>
    </>
  );
}
