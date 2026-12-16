export const runtime = 'edge';
'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase, publicUrl } from '@/lib/supabase';
const label = { published: 'Ù…Ù†Ø´ÙˆØ±', draft: 'Ù…Ø³ÙˆØ¯Ø©', hidden: 'Ù…Ø®ÙÙŠ' };
export default function Projects() {
  const [rows, setRows] = useState([]); const [services, setServices] = useState([]);
  const [q, setQ] = useState(''); const [sv, setSv] = useState(''); const [msg, setMsg] = useState('');
  const load = async () => {
    const { data: sd } = await supabase.from('services').select('id,title_ar').order('sort_order'); setServices(sd || []);
    const { data, error } = await supabase.from('projects').select('id,title_ar,title_en,status,created_at,sort_order,service_id,project_images(path,thumb_path,is_cover)').order('sort_order').order('created_at', { ascending: false });
    if (error) setMsg('ØªØ¹Ø°Ù‘Ø± ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ù…Ø´Ø§Ø±ÙŠØ¹: ' + error.message); else setRows(data);
  };
  useEffect(() => { load(); }, []);
  const svName = (id) => services.find((s) => s.id === id)?.title_ar || '';
  const shown = rows.filter((r) => (!sv || r.service_id === sv) && (!q || (r.title_ar + r.title_en).toLowerCase().includes(q.toLowerCase())));
  const setStatus = async (r, status) => {
    const { error } = await supabase.from('projects').update({ status }).eq('id', r.id);
    setMsg(error ? 'ÙØ´Ù„ Ø§Ù„ØªØ­Ø¯ÙŠØ«: ' + error.message : 'ØªÙ… Ø§Ù„ØªØ­Ø¯ÙŠØ«.'); load();
  };
  const move = async (r, d) => {
    const { error } = await supabase.from('projects').update({ sort_order: r.sort_order + d }).eq('id', r.id);
    if (error) setMsg(error.message); load();
  };
  const del = async (r) => {
    const warn = r.status === 'published' ? 'Ù‡Ø°Ø§ Ø§Ù„Ù…Ø´Ø±ÙˆØ¹ Ù…Ù†Ø´ÙˆØ± Ø­Ø§Ù„ÙŠÙ‹Ø§ ÙˆØ³ÙŠØ®ØªÙÙŠ Ù…Ù† Ø§Ù„Ù…ÙˆÙ‚Ø¹ ÙˆØ§Ù„ØªØ·Ø¨ÙŠÙ‚ Ù†Ù‡Ø§Ø¦ÙŠÙ‹Ø§ Ù…Ø¹ ÙƒÙ„ ØµÙˆØ±Ù‡. ' : '';
    if (!confirm(`${warn}Ø­Ø°Ù Ø§Ù„Ù…Ø´Ø±ÙˆØ¹ Â«${r.title_ar || r.title_en}Â» Ù†Ù‡Ø§Ø¦ÙŠÙ‹Ø§ØŸ Ù„Ø§ ÙŠÙ…ÙƒÙ† Ø§Ù„ØªØ±Ø§Ø¬Ø¹. (Ù„Ù„Ø¥Ø®ÙØ§Ø¡ ÙÙ‚Ø· Ø§Ø®ØªØ§Ø±ÙŠ Â«Ø¥Ø®ÙØ§Ø¡Â»).`)) return;
    const paths = r.project_images.flatMap((i) => [i.path, i.thumb_path]).filter(Boolean);
    if (paths.length) await supabase.storage.from('media').remove(paths);
    const { error } = await supabase.from('projects').delete().eq('id', r.id);
    setMsg(error ? 'ÙØ´Ù„ Ø§Ù„Ø­Ø°Ù: ' + error.message : 'ØªÙ… Ø­Ø°Ù Ø§Ù„Ù…Ø´Ø±ÙˆØ¹ ÙˆØµÙˆØ±Ù‡.'); load();
  };
  return (
    <>
      <h2>Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…Ø´Ø§Ø±ÙŠØ¹</h2>
      <div className="acts"><Link className="btn" href="/admin/projects/edit">Ø¥Ø¶Ø§ÙØ© Ù…Ø´Ø±ÙˆØ¹ Ø¬Ø¯ÙŠØ¯</Link></div>
      <div className="cols">
        <input placeholder="Ø¨Ø­Ø« Ø¨Ø§Ø³Ù… Ø§Ù„Ù…Ø´Ø±ÙˆØ¹" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={sv} onChange={(e) => setSv(e.target.value)}><option value="">ÙƒÙ„ Ø§Ù„Ø®Ø¯Ù…Ø§Øª</option>{services.map((s) => <option key={s.id} value={s.id}>{s.title_ar}</option>)}</select>
      </div>
      {msg && <div className="msg ok">{msg}</div>}
      <div className="tbl" style={{ marginTop: 14 }}>
        {shown.length === 0 && <div className="card">Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…Ø´Ø§Ø±ÙŠØ¹ Ø¨Ø¹Ø¯. Ø§Ø¶ØºØ·ÙŠ Â«Ø¥Ø¶Ø§ÙØ© Ù…Ø´Ø±ÙˆØ¹ Ø¬Ø¯ÙŠØ¯Â» Ù„ØªØ¨Ø¯Ø¦ÙŠ.</div>}
        {shown.map((r) => {
          const cover = r.project_images.find((i) => i.is_cover) || r.project_images[0];
          return (
            <div className="item" key={r.id}>
              {cover ? <img src={publicUrl(cover.thumb_path || cover.path)} alt="" /> : <div className="nothumb" />}
              <div className="grow">
                <b>{r.title_ar || r.title_en || '(Ø¨Ø¯ÙˆÙ† Ø§Ø³Ù…)'}</b><br />
                <small>{svName(r.service_id)} Â· {new Date(r.created_at).toLocaleDateString('ar-SA')}</small><br />
                <span className={`pill ${r.status}`}>{label[r.status]}</span>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end', maxWidth: 360 }}>
                <Link className="btn sm light" href={`/admin/projects/edit?id=${r.id}`}>ØªØ¹Ø¯ÙŠÙ„</Link>
                {r.status !== 'published' && <button className="btn sm" onClick={() => setStatus(r, 'published')}>Ù†Ø´Ø±</button>}
                {r.status === 'published' && <button className="btn sm light" onClick={() => setStatus(r, 'hidden')}>Ø¥Ø®ÙØ§Ø¡</button>}
                <button className="btn sm light" onClick={() => move(r, -1)} aria-label="Ø£Ø¹Ù„Ù‰">â–²</button>
                <button className="btn sm light" onClick={() => move(r, 1)} aria-label="Ø£Ø³ÙÙ„">â–¼</button>
                <button className="btn sm red" onClick={() => del(r)}>Ø­Ø°Ù</button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

