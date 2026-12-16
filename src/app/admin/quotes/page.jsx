export const runtime = 'edge';
'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
const ST = { new: 'Ø¬Ø¯ÙŠØ¯', contacted: 'ØªÙ… Ø§Ù„ØªÙˆØ§ØµÙ„', in_progress: 'Ù‚ÙŠØ¯ Ø§Ù„ØªÙ†ÙÙŠØ° Ø£Ùˆ Ø§Ù„Ù…ØªØ§Ø¨Ø¹Ø©', completed: 'Ù…ÙƒØªÙ…Ù„', archived: 'Ù…Ø¤Ø±Ø´Ù' };
export default function Quotes() {
  const [rows, setRows] = useState([]); const [f, setF] = useState(''); const [q, setQ] = useState('');
  const [open, setOpen] = useState(null); const [links, setLinks] = useState({}); const [msg, setMsg] = useState('');
  const load = async () => {
    const { data, error } = await supabase.from('quotes').select('*, services(title_ar), quote_files(*)').order('created_at', { ascending: false });
    if (error) setMsg('ØªØ¹Ø°Ù‘Ø± ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ø·Ù„Ø¨Ø§Øª: ' + error.message); else setRows(data);
  };
  useEffect(() => { load(); }, []);
  useEffect(() => { // Ø±Ø§Ø¨Ø· ÙˆØ§ØªØ³Ø§Ø¨ ÙŠÙØªØ­ Ø§Ù„Ø·Ù„Ø¨ Ù…Ø¨Ø§Ø´Ø±Ø©: /admin/quotes?open=<id>
    const id = new URLSearchParams(window.location.search).get('open');
    const r = id && rows.find((x) => x.id === id);
    if (r && open !== id) show(r);
  }, [rows]);
  const shown = rows.filter((r) => (!f || r.status === f) && (!q || `${r.number}${r.name}${r.phone}${r.city}${r.details}`.includes(q.replace('#', ''))));
  const upd = async (r, patch) => {
    const { error } = await supabase.from('quotes').update(patch).eq('id', r.id);
    setMsg(error ? 'ÙØ´Ù„ Ø§Ù„ØªØ­Ø¯ÙŠØ«: ' + error.message : 'ØªÙ… Ø§Ù„Ø­ÙØ¸.');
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
    const head = ['Ø±Ù‚Ù… Ø§Ù„Ø·Ù„Ø¨', 'Ø§Ù„ØªØ§Ø±ÙŠØ®', 'Ø§Ù„Ø§Ø³Ù…', 'Ø§Ù„Ù‡Ø§ØªÙ', 'Ø§Ù„Ù…Ø¯ÙŠÙ†Ø©', 'Ø§Ù„Ø®Ø¯Ù…Ø©', 'Ø§Ù„ØªÙØ§ØµÙŠÙ„', 'Ø§Ù„Ø­Ø§Ù„Ø©', 'Ù…Ù„Ø§Ø­Ø¸Ø§Øª', 'Ø¹Ø¯Ø¯ Ø§Ù„Ù…Ø±ÙÙ‚Ø§Øª'];
    const lines = shown.map((r) => [r.number, new Date(r.created_at).toLocaleString('ar-SA'), r.name, r.phone, r.city, r.services?.title_ar, r.details, ST[r.status], r.internal_notes, r.quote_files.length].map(esc).join(','));
    const blob = new Blob(['\ufeff' + [head.map(esc).join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'alrayan-quotes.csv'; a.click();
  };
  return (
    <>
      <h2>Ø·Ù„Ø¨Ø§Øª Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡</h2>
      <div className="cols">
        <input placeholder="Ø¨Ø­Ø« Ø¨Ø§Ù„Ø§Ø³Ù… Ø£Ùˆ Ø§Ù„Ù‡Ø§ØªÙ Ø£Ùˆ Ø§Ù„Ù…Ø¯ÙŠÙ†Ø©" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={f} onChange={(e) => setF(e.target.value)}><option value="">ÙƒÙ„ Ø§Ù„Ø­Ø§Ù„Ø§Øª</option>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </div>
      <div className="acts"><button className="btn light sm" onClick={csv}>ØªØµØ¯ÙŠØ± CSV</button></div>
      {msg && <div className="msg ok">{msg}</div>}
      <div className="tbl">
        {shown.length === 0 && <div className="card">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø·Ù„Ø¨Ø§Øª.</div>}
        {shown.map((r) => (
          <div className="card" key={r.id} style={{ margin: 0 }}>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center' }}>
              <div><b>#{r.number} Â· {r.name}</b> Â· <span dir="ltr">{r.phone}</span> Â· {r.city}<br /><small>{r.services?.title_ar} Â· {new Date(r.created_at).toLocaleString('ar-SA')}</small></div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <select style={{ width: 200 }} value={r.status} onChange={(e) => upd(r, { status: e.target.value })}>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                <button className="btn sm light" onClick={() => show(r)}>{open === r.id ? 'Ø¥ØºÙ„Ø§Ù‚' : 'Ø§Ù„ØªÙØ§ØµÙŠÙ„'}</button>
              </div>
            </div>
            {open === r.id && (
              <div style={{ marginTop: 12 }}>
                <p style={{ whiteSpace: 'pre-wrap' }}>{r.details}</p>
                <div className="acts">
                  <a className="btn sm" href={`tel:${r.phone}`}>Ø§ØªØµØ§Ù„</a>
                  <a className="btn sm light" target="_blank" rel="noopener" href={`https://wa.me/${r.phone.replace(/[^0-9]/g, '').replace(/^0/, '966')}`}>ÙˆØ§ØªØ³Ø§Ø¨</a>
                </div>
                {r.quote_files.length > 0 && <><b>Ø§Ù„Ù…Ø±ÙÙ‚Ø§Øª</b><ul>{r.quote_files.map((fl) => (
                  <li key={fl.id}>{links[fl.id] ? <a href={links[fl.id]} target="_blank" rel="noopener" style={{ textDecoration: 'underline' }}>{fl.name}</a> : fl.name} <small>({Math.round(fl.size / 1024)} Ùƒ.Ø¨)</small></li>))}</ul></>}
                <label>Ù…Ù„Ø§Ø­Ø¸Ø§Øª Ø¯Ø§Ø®Ù„ÙŠØ©</label>
                <textarea defaultValue={r.internal_notes} onBlur={(e) => e.target.value !== r.internal_notes && upd(r, { internal_notes: e.target.value })} />
              </div>)}
          </div>))}
      </div>
    </>
  );
}

