export const runtime = 'edge';
'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase, publicUrl } from '@/lib/supabase';
import { validateImage, processImage, MAX_UPLOAD_MB } from '@/lib/imageTools';

function Editor() {
  const router = useRouter(); const params = useSearchParams();
  const existingId = params.get('id');
  const [pid] = useState(() => existingId || crypto.randomUUID());
  const [p, setP] = useState({ title_ar: '', title_en: '', desc_ar: '', desc_en: '', service_id: '', status: 'draft' });
  const [images, setImages] = useState([]); const [removed, setRemoved] = useState([]); // [{id, paths:[], saved}]
  const [services, setServices] = useState([]); const [msg, setMsg] = useState(null);
  const [prog, setProg] = useState(null); const [saving, setSaving] = useState(false); const [loaded, setLoaded] = useState(!existingId);

  useEffect(() => { (async () => {
    const { data: sd } = await supabase.from('services').select('id,title_ar,slug').order('sort_order'); setServices(sd || []);
    if (existingId) {
      const { data, error } = await supabase.from('projects').select('*, project_images(*)').eq('id', existingId).maybeSingle();
      if (error || !data) { setMsg({ bad: true, t: 'ØªØ¹Ø°Ù‘Ø± ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ù…Ø´Ø±ÙˆØ¹.' }); return; }
      const { project_images, ...rest } = data; setP(rest);
      setImages([...project_images].sort((a, b) => a.sort_order - b.sort_order).map((i) => ({ ...i, saved: true })));
      setLoaded(true);
    }
  })(); }, [existingId]);

  const set = (k) => (e) => setP({ ...p, [k]: e.target.value });

  const upload = async (files) => {
    const list = [...files]; const added = []; const errs = [];
    for (let i = 0; i < list.length; i++) {
      const f = list[i]; setProg({ i: i + 1, n: list.length, name: f.name });
      const bad = validateImage(f); if (bad) { errs.push(`${f.name}: ${bad}`); continue; }
      try {
        const { full, thumb } = await processImage(f);
        const base = `projects/${pid}/${crypto.randomUUID()}`;
        const a = await supabase.storage.from('media').upload(`${base}.webp`, full, { contentType: 'image/webp' });
        if (a.error) throw a.error;
        const b = await supabase.storage.from('media').upload(`${base}_t.webp`, thumb, { contentType: 'image/webp' });
        if (b.error) throw b.error;
        added.push({ id: crypto.randomUUID(), project_id: pid, path: `${base}.webp`, thumb_path: `${base}_t.webp`, alt_ar: '', alt_en: '', is_cover: false, saved: false });
      } catch (x) { errs.push(`${f.name}: ÙØ´Ù„ Ø§Ù„Ø±ÙØ¹ (${x.message})`); }
    }
    setProg(null);
    setImages((cur) => { const all = [...cur, ...added]; if (all.length && !all.some((x) => x.is_cover)) all[0] = { ...all[0], is_cover: true }; return all; });
    setMsg(errs.length ? { bad: true, t: errs.join(' | ') } : { t: `ØªÙ… Ø±ÙØ¹ ${added.length} ØµÙˆØ±Ø©. Ø§Ø¶ØºØ·ÙŠ Ø­ÙØ¸ Ø£Ùˆ Ù†Ø´Ø± Ù„ØªØ«Ø¨ÙŠØª Ø§Ù„Ù…Ø´Ø±ÙˆØ¹.` });
  };

  const replace = async (img, file) => {
    const bad = validateImage(file); if (bad) { setMsg({ bad: true, t: bad }); return; }
    try {
      const { full, thumb } = await processImage(file);
      const base = `projects/${pid}/${crypto.randomUUID()}`;
      const a = await supabase.storage.from('media').upload(`${base}.webp`, full, { contentType: 'image/webp' }); if (a.error) throw a.error;
      const b = await supabase.storage.from('media').upload(`${base}_t.webp`, thumb, { contentType: 'image/webp' }); if (b.error) throw b.error;
      setRemoved((r) => [...r, { id: null, paths: [img.path, img.thumb_path].filter(Boolean) }]);
      setImages(images.map((x) => (x.id === img.id ? { ...x, path: `${base}.webp`, thumb_path: `${base}_t.webp` } : x)));
    } catch (x) { setMsg({ bad: true, t: 'ÙØ´Ù„ Ø§Ø³ØªØ¨Ø¯Ø§Ù„ Ø§Ù„ØµÙˆØ±Ø©: ' + x.message }); }
  };
  const upd = (id, patch) => setImages(images.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const setCover = (id) => setImages(images.map((x) => ({ ...x, is_cover: x.id === id })));
  const move = (i, d) => { const a = [...images]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setImages(a); };
  const del = (img) => {
    if (p.status === 'published' && img.saved && !confirm('Ù‡Ø°Ù‡ Ø§Ù„ØµÙˆØ±Ø© Ø¸Ø§Ù‡Ø±Ø© Ø§Ù„Ø¢Ù† ÙÙŠ Ø§Ù„Ù…ÙˆÙ‚Ø¹ ÙˆØ§Ù„ØªØ·Ø¨ÙŠÙ‚. Ø³ÙŠØªÙ… Ø­Ø°ÙÙ‡Ø§ Ø¹Ù†Ø¯ Ø§Ù„Ø­ÙØ¸. Ù…ØªØ§Ø¨Ø¹Ø©ØŸ')) return;
    setRemoved((r) => [...r, { id: img.saved ? img.id : null, paths: [img.path, img.thumb_path].filter(Boolean) }]);
    const rest = images.filter((x) => x.id !== img.id);
    if (img.is_cover && rest.length) rest[0] = { ...rest[0], is_cover: true };
    setImages(rest);
  };

  const save = async (status) => {
    if (!p.service_id) { setMsg({ bad: true, t: 'Ø§Ø®ØªØ§Ø±ÙŠ Ø§Ù„Ø®Ø¯Ù…Ø© Ø§Ù„ØªØ§Ø¨Ø¹Ø© Ù„Ù„Ù…Ø´Ø±ÙˆØ¹.' }); return; }
    if (!p.title_ar.trim() && !p.title_en.trim()) { setMsg({ bad: true, t: 'Ø§ÙƒØªØ¨ÙŠ Ø§Ø³Ù… Ø§Ù„Ù…Ø´Ø±ÙˆØ¹ Ø¨Ø§Ù„Ø¹Ø±Ø¨ÙŠØ© Ø£Ùˆ Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠØ©.' }); return; }
    if (status === 'published' && images.length === 0) { setMsg({ bad: true, t: 'Ø£Ø¶ÙŠÙÙŠ ØµÙˆØ±Ø© ÙˆØ§Ø­Ø¯Ø© Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„ Ù‚Ø¨Ù„ Ø§Ù„Ù†Ø´Ø±.' }); return; }
    setSaving(true); setMsg(null);
    try {
      const row = { id: pid, service_id: p.service_id, title_ar: p.title_ar, title_en: p.title_en, desc_ar: p.desc_ar, desc_en: p.desc_en, status };
      const r1 = await supabase.from('projects').upsert(row); if (r1.error) throw r1.error;
      const delIds = removed.filter((x) => x.id).map((x) => x.id);
      if (delIds.length) { const d = await supabase.from('project_images').delete().in('id', delIds); if (d.error) throw d.error; }
      const clr = await supabase.from('project_images').update({ is_cover: false }).eq('project_id', pid); if (clr.error) throw clr.error;
      if (images.length) {
        const rows = images.map((x, i) => ({ id: x.id, project_id: pid, path: x.path, thumb_path: x.thumb_path, alt_ar: x.alt_ar, alt_en: x.alt_en, sort_order: i, is_cover: x.is_cover }));
        const r2 = await supabase.from('project_images').upsert(rows); if (r2.error) throw r2.error;
      }
      const toRemove = removed.flatMap((x) => x.paths); // Ù„Ø§ Ù†Ø­Ø°Ù Ø§Ù„Ù…Ù„ÙØ§Øª Ø¥Ù„Ø§ Ø¨Ø¹Ø¯ Ù†Ø¬Ø§Ø­ Ø­ÙØ¸ Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª
      if (toRemove.length) await supabase.storage.from('media').remove(toRemove);
      setRemoved([]); setP({ ...p, status }); setImages(images.map((x) => ({ ...x, saved: true })));
      setMsg({ t: status === 'published' ? 'ØªÙ… Ø§Ù„Ù†Ø´Ø±. Ø§Ù„Ù…Ø´Ø±ÙˆØ¹ Ø¸Ø§Ù‡Ø± Ø§Ù„Ø¢Ù† ÙÙŠ Ø§Ù„Ù…ÙˆÙ‚Ø¹ ÙˆØ§Ù„ØªØ·Ø¨ÙŠÙ‚.' : 'ØªÙ… Ø§Ù„Ø­ÙØ¸ ÙƒÙ…Ø³ÙˆØ¯Ø© (ØºÙŠØ± Ø¸Ø§Ù‡Ø± Ù„Ù„Ø²ÙˆØ§Ø±).' });
      if (!existingId) router.replace(`/admin/projects/edit?id=${pid}`);
    } catch (x) { setMsg({ bad: true, t: 'ÙØ´Ù„ Ø§Ù„Ø­ÙØ¸: ' + (x.message || 'Ø®Ø·Ø£ ØºÙŠØ± Ù…Ø¹Ø±ÙˆÙ') + '. Ø¨ÙŠØ§Ù†Ø§ØªÙƒ Ù…Ø§ Ø²Ø§Ù„Øª ÙÙŠ Ø§Ù„ØµÙØ­Ø©.' }); }
    setSaving(false);
  };

  if (!loaded) return <p>Ø¬Ø§Ø±Ù Ø§Ù„ØªØ­Ù…ÙŠÙ„â€¦</p>;
  const cover = images.find((x) => x.is_cover);
  return (
    <>
      <h2>{existingId ? 'ØªØ¹Ø¯ÙŠÙ„ Ù…Ø´Ø±ÙˆØ¹' : 'Ø¥Ø¶Ø§ÙØ© Ù…Ø´Ø±ÙˆØ¹ Ø¬Ø¯ÙŠØ¯'}</h2>
      <div className="card">
        <div className="cols">
          <div><label>Ø§Ø³Ù… Ø§Ù„Ù…Ø´Ø±ÙˆØ¹ (Ø¹Ø±Ø¨ÙŠ)</label><input value={p.title_ar} onChange={set('title_ar')} /></div>
          <div><label>Project name (English)</label><input value={p.title_en} onChange={set('title_en')} dir="ltr" /></div>
        </div>
        <label>Ø§Ù„Ø®Ø¯Ù…Ø© Ø§Ù„ØªØ§Ø¨Ø¹Ø© Ù„Ù‡</label>
        <select value={p.service_id} onChange={set('service_id')}><option value="">Ø§Ø®ØªØ§Ø±ÙŠ Ø§Ù„Ø®Ø¯Ù…Ø©</option>{services.map((s) => <option key={s.id} value={s.id}>{s.title_ar}</option>)}</select>
        <div className="cols">
          <div><label>ÙˆØµÙ Ø§Ù„Ù…Ø´Ø±ÙˆØ¹ (Ø¹Ø±Ø¨ÙŠ)</label><textarea value={p.desc_ar} onChange={set('desc_ar')} /></div>
          <div><label>Description (English)</label><textarea value={p.desc_en} onChange={set('desc_en')} dir="ltr" /></div>
        </div>
      </div>

      <div className="card">
        <h3>Ø§Ù„ØµÙˆØ±</h3>
        <p><small>JPEG Ø£Ùˆ PNG Ø£Ùˆ WebPØŒ Ø­ØªÙ‰ {MAX_UPLOAD_MB} Ù…ÙŠØ¬Ø§Ø¨Ø§ÙŠØª Ù„Ù„ØµÙˆØ±Ø©. ØªÙØ¶ØºØ· ÙˆØªÙØ­Ø³ÙŽÙ‘Ù† ØªÙ„Ù‚Ø§Ø¦ÙŠÙ‹Ø§. Ù…Ù† Ø§Ù„Ù‡Ø§ØªÙ ÙŠÙ…ÙƒÙ†Ùƒ Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„ØµÙˆØ± Ù…Ù† Ø§Ù„Ù…Ø¹Ø±Ø¶ Ø£Ùˆ Ø§Ù„ØªÙ‚Ø§Ø· ØµÙˆØ±Ø© Ø¨Ø§Ù„ÙƒØ§Ù…ÙŠØ±Ø§.</small></p>
        <label className="btn" style={{ cursor: 'pointer', margin: 0 }}>Ø±ÙØ¹ ØµÙˆØ± (ÙˆØ§Ø­Ø¯Ø© Ø£Ùˆ Ø¹Ø¯Ø© ØµÙˆØ±)
          <input type="file" multiple accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { upload(e.target.files); e.target.value = ''; }} /></label>
        {prog && <div style={{ marginTop: 10 }}>Ø¬Ø§Ø±Ù Ø±ÙØ¹ {prog.i} Ù…Ù† {prog.n}: {prog.name}<div className="bar"><i style={{ width: `${((prog.i - 1) / prog.n) * 100}%` }} /></div></div>}
        <div className="imgs" style={{ marginTop: 14 }}>
          {images.map((im, i) => (
            <div key={im.id} className={`imgc ${im.is_cover ? 'cover' : ''}`}>
              <img src={publicUrl(im.thumb_path || im.path)} alt={im.alt_ar} />
              <label>Ù†Øµ Ø¨Ø¯ÙŠÙ„ (Ø¹Ø±Ø¨ÙŠ)</label><input value={im.alt_ar} onChange={(e) => upd(im.id, { alt_ar: e.target.value })} />
              <label>Alt text (English)</label><input value={im.alt_en} onChange={(e) => upd(im.id, { alt_en: e.target.value })} dir="ltr" />
              <div className="acts">
                <button type="button" className="btn sm light" onClick={() => setCover(im.id)}>{im.is_cover ? 'â˜… Ø±Ø¦ÙŠØ³ÙŠØ©' : 'Ø§Ø¬Ø¹Ù„Ù‡Ø§ Ø±Ø¦ÙŠØ³ÙŠØ©'}</button>
                <button type="button" className="btn sm light" onClick={() => move(i, -1)}>â—€</button>
                <button type="button" className="btn sm light" onClick={() => move(i, 1)}>â–¶</button>
                <label className="btn sm light" style={{ margin: 0, cursor: 'pointer' }}>Ø§Ø³ØªØ¨Ø¯Ø§Ù„<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { if (e.target.files[0]) replace(im, e.target.files[0]); e.target.value = ''; }} /></label>
                <button type="button" className="btn sm red" onClick={() => del(im)}>Ø­Ø°Ù</button>
              </div>
            </div>))}
        </div>
      </div>

      <div className="card">
        <h3>Ù…Ø¹Ø§ÙŠÙ†Ø©</h3>
        <div className="item">{cover ? <img src={publicUrl(cover.thumb_path || cover.path)} alt="" /> : <div className="nothumb" />}
          <div className="grow"><b>{p.title_ar || p.title_en || '(Ø¨Ø¯ÙˆÙ† Ø§Ø³Ù…)'}</b><br /><small>{services.find((s) => s.id === p.service_id)?.title_ar || 'Ø§Ù„Ø®Ø¯Ù…Ø© ØºÙŠØ± Ù…Ø­Ø¯Ø¯Ø©'} Â· {images.length} ØµÙˆØ±Ø©</small></div>
          <span className={`pill ${p.status}`}>{{ published: 'Ù…Ù†Ø´ÙˆØ±', draft: 'Ù…Ø³ÙˆØ¯Ø©', hidden: 'Ù…Ø®ÙÙŠ' }[p.status]}</span></div>
      </div>

      {msg && <div className={`msg ${msg.bad ? 'bad' : 'ok'}`} role="status">{msg.t}</div>}
      <div className="acts">
        <button className="btn" disabled={saving} onClick={() => save('published')}>{saving ? 'Ø¬Ø§Ø±Ù Ø§Ù„Ø­ÙØ¸â€¦' : 'Ù†Ø´Ø±'}</button>
        <button className="btn light" disabled={saving} onClick={() => save('draft')}>Ø­ÙØ¸ ÙƒÙ…Ø³ÙˆØ¯Ø©</button>
        {p.status === 'published' && <button className="btn light" disabled={saving} onClick={() => save('hidden')}>Ø¥Ø®ÙØ§Ø¡ Ø¯ÙˆÙ† Ø­Ø°Ù</button>}
        <button className="btn light" onClick={() => router.push('/admin/projects')}>Ø±Ø¬ÙˆØ¹ Ù„Ù„Ù‚Ø§Ø¦Ù…Ø©</button>
      </div>
    </>
  );
}
export default function Page() { return <Suspense fallback={<p>Ø¬Ø§Ø±Ù Ø§Ù„ØªØ­Ù…ÙŠÙ„â€¦</p>}><Editor /></Suspense>; }

