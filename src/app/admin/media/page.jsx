export const runtime = 'edge';
'use client';
import { useEffect, useState } from 'react';
import { supabase, publicUrl } from '@/lib/supabase';
const st = { published: 'Ù…Ù†Ø´ÙˆØ±', draft: 'Ù…Ø³ÙˆØ¯Ø©', hidden: 'Ù…Ø®ÙÙŠ' };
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
    const warn = pub ? `ØªØ­Ø°ÙŠØ±: Ù‡Ø°Ù‡ Ø§Ù„ØµÙˆØ±Ø© ØªÙØ³ØªØ®Ø¯Ù… ÙÙŠ Ù…Ø´Ø±ÙˆØ¹ Ù…Ù†Ø´ÙˆØ± Â«${r.projects.title_ar || r.projects.title_en}Â»${r.is_cover ? ' ÙˆÙ‡ÙŠ ØµÙˆØ±ØªÙ‡ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠØ©' : ''}ØŒ ÙˆØ³ØªØ®ØªÙÙŠ Ù…Ù† Ø§Ù„Ù…ÙˆÙ‚Ø¹ ÙˆØ§Ù„ØªØ·Ø¨ÙŠÙ‚. ` : '';
    if (!confirm(`${warn}Ø­Ø°Ù Ø§Ù„ØµÙˆØ±Ø© Ù†Ù‡Ø§Ø¦ÙŠÙ‹Ø§ØŸ`)) return;
    const d = await supabase.from('project_images').delete().eq('id', r.id);
    if (d.error) { setMsg('ÙØ´Ù„ Ø§Ù„Ø­Ø°Ù: ' + d.error.message); return; }
    await supabase.storage.from('media').remove([r.path, r.thumb_path].filter(Boolean));
    setMsg('ØªÙ… Ø­Ø°Ù Ø§Ù„ØµÙˆØ±Ø©.'); load();
  };
  return (
    <>
      <h2>Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„ØµÙˆØ±</h2>
      <p>ÙƒÙ„ ØµÙˆØ± Ø§Ù„Ù…Ø´Ø§Ø±ÙŠØ¹ Ù…Ø¹ Ø§Ù„Ù…Ø´Ø±ÙˆØ¹ Ø§Ù„Ø°ÙŠ ÙŠØ³ØªØ®Ø¯Ù… ÙƒÙ„ ØµÙˆØ±Ø©. Ù„Ø¥Ø¶Ø§ÙØ© ØµÙˆØ± Ø¬Ø¯ÙŠØ¯Ø© Ø§ÙØªØ­ÙŠ Ø§Ù„Ù…Ø´Ø±ÙˆØ¹ Ù…Ù† Â«Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…Ø´Ø§Ø±ÙŠØ¹Â».</p>
      <input placeholder="Ø¨Ø­Ø« Ø¨Ø§Ø³Ù… Ø§Ù„Ù…Ø´Ø±ÙˆØ¹ Ø£Ùˆ Ø§Ù„Ù†Øµ Ø§Ù„Ø¨Ø¯ÙŠÙ„" value={q} onChange={(e) => setQ(e.target.value)} />
      {msg && <div className="msg ok">{msg}</div>}
      <div className="imgs" style={{ marginTop: 14 }}>
        {shown.length === 0 && <div className="card">Ù„Ø§ ØªÙˆØ¬Ø¯ ØµÙˆØ± Ø¨Ø¹Ø¯.</div>}
        {shown.map((r) => (
          <div className="imgc" key={r.id}>
            <img src={publicUrl(r.thumb_path || r.path)} alt={r.alt_ar} loading="lazy" />
            <p><b>{r.projects?.title_ar || r.projects?.title_en || 'â€”'}</b><br /><span className={`pill ${r.projects?.status}`}>{st[r.projects?.status]}</span>{r.is_cover && ' â˜… Ø±Ø¦ÙŠØ³ÙŠØ©'}</p>
            <div className="acts">
              <button className="btn sm light" onClick={() => { navigator.clipboard.writeText(publicUrl(r.path)); setMsg('ØªÙ… Ù†Ø³Ø® Ø±Ø§Ø¨Ø· Ø§Ù„ØµÙˆØ±Ø©.'); }}>Ù†Ø³Ø® Ø§Ù„Ø±Ø§Ø¨Ø·</button>
              <button className="btn sm red" onClick={() => del(r)}>Ø­Ø°Ù</button>
            </div>
          </div>))}
      </div>
    </>
  );
}

