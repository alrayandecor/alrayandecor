'use client';

import { useEffect, useState } from 'react';
import { supabase, publicUrl } from '@/lib/supabase';
import { PROJECT_TYPES, CONTRACT_STATUSES, lab } from '@/config/taxonomy';
import { validateImage, processImage } from '@/lib/imageTools';
import { parseVideoUrl } from '@/lib/video';
import SingleImage from '@/components/SingleImage';

const NEXT = { contracted: 'ongoing', ongoing: 'completed' };
export default function Partners() {
  const [tab, setTab] = useState('partners'); const [msg, setMsg] = useState(null);
  const ok = (e, t) => setMsg(e ? { bad: true, t: 'فشل: ' + e.message } : { t });
  return (
    <>
      <h2>شركاء النجاح والمشاريع</h2>
      <div className="msg ok" style={{ background: '#fff6df', color: '#6b4a00' }}>ضوابط النشر: لا يظهر شريك أو مشروع في الموقع إلا إذا فعّلتِ «تمت موافقة الجهة على النشر» و«ظاهر». لا تضيفي شركة كشريك أو عميل دون علاقة فعلية وموافقة.</div>
      <div className="tabsbar"><button className={tab === 'partners' ? 'on' : ''} onClick={() => setTab('partners')}>الشركاء</button><button className={tab === 'projects' ? 'on' : ''} onClick={() => setTab('projects')}>المشاريع (متعاقد / قيد التنفيذ / مكتمل)</button></div>
      {msg && <div className={`msg ${msg.bad ? 'bad' : 'ok'}`}>{msg.t}</div>}
      {tab === 'partners' ? <PartnersTab ok={ok} /> : <ProjectsTab ok={ok} />}
    </>
  );
}

function PartnersTab({ ok }) {
  const [rows, setRows] = useState([]);
  const load = async () => { const { data, error } = await supabase.from('partners').select('*').order('sort_order').order('created_at'); if (error) ok(error); setRows(data || []); };
  useEffect(() => { load(); }, []);
  const edit = (id, p) => setRows(rows.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const add = async () => { const { error } = await supabase.from('partners').insert({ name_ar: 'شريك جديد', sort_order: rows.length + 1, visible: false, publish_consent: false }); ok(error, 'تمت إضافة شريك (غير ظاهر). عدّلي بياناته ثم فعّلي الموافقة والظهور.'); load(); };
  const save = async (r) => { const { error } = await supabase.from('partners').update({ name_ar: r.name_ar, name_en: r.name_en, description_ar: r.description_ar, description_en: r.description_en, website: r.website, logo_path: r.logo_path, visible: r.visible, publish_consent: r.publish_consent, sort_order: r.sort_order }).eq('id', r.id); ok(error, 'تم حفظ الشريك.'); };
  const del = async (r) => { if (!confirm(`حذف «${r.name_ar}» نهائيًا؟`)) return; if (r.logo_path) await supabase.storage.from('media').remove([r.logo_path]); const { error } = await supabase.from('partners').delete().eq('id', r.id); ok(error, 'تم الحذف.'); load(); };
  const move = async (i, d) => { const a = rows[i], b = rows[i + d]; if (!b) return; await supabase.from('partners').update({ sort_order: b.sort_order }).eq('id', a.id); await supabase.from('partners').update({ sort_order: a.sort_order }).eq('id', b.id); load(); };
  return (
    <>
      <div className="acts"><button className="btn" onClick={add}>إضافة شريك</button></div>
      {rows.length === 0 && <div className="card">لا يوجد شركاء بعد. سيعرض الموقع العبارة الرئيسية مع رسالة تعريفية دون اختلاق شركاء.</div>}
      {rows.map((r, i) => (
        <details key={r.id} className="card" open={!r.name_ar || r.name_ar === 'شريك جديد'}>
          <summary><b>{r.name_ar}</b> <span className={`pill ${r.visible && r.publish_consent ? 'published' : 'hidden'}`}>{r.visible && r.publish_consent ? 'ظاهر في الموقع' : 'غير ظاهر'}</span></summary>
          <div className="row2"><div><label>اسم الشركة (عربي)</label><input value={r.name_ar} onChange={(e) => edit(r.id, { name_ar: e.target.value })} /></div><div><label>Company name (English)</label><input dir="ltr" value={r.name_en} onChange={(e) => edit(r.id, { name_en: e.target.value })} /></div>
            <div><label>طبيعة التعاون (عربي)</label><textarea value={r.description_ar} onChange={(e) => edit(r.id, { description_ar: e.target.value })} /></div><div><label>Cooperation (English)</label><textarea dir="ltr" value={r.description_en} onChange={(e) => edit(r.id, { description_en: e.target.value })} /></div></div>
          <label>موقع الشركة (اختياري، بموافقتها)</label><input dir="ltr" value={r.website} onChange={(e) => edit(r.id, { website: e.target.value })} placeholder="https://" />
          <label>الشعار</label><SingleImage path={r.logo_path} folder="partners" onChange={async (np) => { edit(r.id, { logo_path: np }); await supabase.from('partners').update({ logo_path: np }).eq('id', r.id); }} />
          <label className="chk"><input type="checkbox" checked={r.publish_consent} onChange={(e) => edit(r.id, { publish_consent: e.target.checked })} /> تمت موافقة الشركة على نشر اسمها وشعارها</label>
          <label className="chk"><input type="checkbox" checked={r.visible} onChange={(e) => edit(r.id, { visible: e.target.checked })} /> ظاهرة (أزيلي العلامة للإخفاء دون حذف)</label>
          <div className="acts"><button className="btn" onClick={() => save(r)}>حفظ</button><button className="btn sm light" onClick={() => move(i, -1)}>▲</button><button className="btn sm light" onClick={() => move(i, 1)}>▼</button><button className="btn sm red" onClick={() => del(r)}>حذف</button></div>
        </details>))}
    </>
  );
}

function ProjectsTab({ ok }) {
  const [rows, setRows] = useState([]); const [partners, setPartners] = useState([]); const [imgs, setImgs] = useState({});
  const load = async () => {
    const a = await supabase.from('contract_projects').select('*').order('sort_order').order('created_at', { ascending: false }); if (a.error) ok(a.error); setRows(a.data || []);
    const b = await supabase.from('partners').select('id,name_ar').order('name_ar'); setPartners(b.data || []);
    const c = await supabase.from('contract_project_images').select('*').order('sort_order'); const m = {}; (c.data || []).forEach((i) => { (m[i.project_id] ||= []).push(i); }); setImgs(m);
  };
  useEffect(() => { load(); }, []);
  const edit = (id, p) => setRows(rows.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const add = async () => { const { error } = await supabase.from('contract_projects').insert({ name_ar: 'مشروع جديد', status: 'contracted', visible: false, publish_consent: false, sort_order: rows.length + 1 }); ok(error, 'تمت إضافة مشروع (غير ظاهر). أكمل بياناته.'); load(); };
  const save = async (r) => {
    if (r.video_url && !parseVideoUrl(r.video_url)) return ok({ message: 'رابط الفيديو غير مدعوم (يوتيوب/إنستغرام/تيك توك).' });
    const { error } = await supabase.from('contract_projects').update({ partner_id: r.partner_id || null, name_ar: r.name_ar, name_en: r.name_en, client_name: r.client_name, city: r.city, project_type: r.project_type, scope_ar: r.scope_ar, scope_en: r.scope_en,
      description_ar: r.description_ar, description_en: r.description_en, status: r.status, start_date: r.start_date || null, video_url: r.video_url, video_path: r.video_path, visible: r.visible, publish_consent: r.publish_consent, sort_order: r.sort_order }).eq('id', r.id);
    ok(error, 'تم حفظ المشروع.');
  };
  const advance = async (r) => { const n = NEXT[r.status]; if (!n) return; const { error } = await supabase.from('contract_projects').update({ status: n }).eq('id', r.id); ok(error, `تم تغيير الحالة إلى «${lab(CONTRACT_STATUSES, n, 'ar')}».`); load(); };
  const del = async (r) => {
    if (!confirm(`حذف «${r.name_ar}» نهائيًا مع صوره؟`)) return;
    const paths = (imgs[r.id] || []).flatMap((i) => [i.path, i.thumb_path]).filter(Boolean); if (paths.length) await supabase.storage.from('media').remove(paths);
    if (r.video_path) await supabase.storage.from('videos').remove([r.video_path]);
    const { error } = await supabase.from('contract_projects').delete().eq('id', r.id); ok(error, 'تم الحذف.'); load();
  };
  const upImages = async (r, files) => {
    for (const f of files) {
      const bad = validateImage(f); if (bad) { ok({ message: `${f.name}: ${bad}` }); continue; }
      try {
        const { full, thumb } = await processImage(f); const base = `contract-projects/${r.id}/${crypto.randomUUID()}`;
        const a = await supabase.storage.from('media').upload(`${base}.webp`, full, { contentType: 'image/webp' }); if (a.error) throw a.error;
        const b = await supabase.storage.from('media').upload(`${base}_t.webp`, thumb, { contentType: 'image/webp' }); if (b.error) throw b.error;
        const { error } = await supabase.from('contract_project_images').insert({ project_id: r.id, path: `${base}.webp`, thumb_path: `${base}_t.webp`, sort_order: (imgs[r.id] || []).length + 1 }); if (error) throw error;
      } catch (e) { ok(e); }
    }
    load();
  };
  const delImage = async (i) => { if (!confirm('حذف الصورة؟')) return; await supabase.storage.from('media').remove([i.path, i.thumb_path].filter(Boolean)); const { error } = await supabase.from('contract_project_images').delete().eq('id', i.id); ok(error, 'تم حذف الصورة.'); load(); };
  const upVideo = async (r, file) => {
    if (!file) return; if (!['video/mp4', 'video/webm'].includes(file.type)) return ok({ message: 'الفيديو يجب أن يكون MP4 أو WebM.' }); if (file.size > 50 * 1024 * 1024) return ok({ message: 'حجم الفيديو أكبر من 50 ميجابايت. استخدمي رابط يوتيوب بدلًا من الرفع.' });
    const path = `contract-projects/${r.id}/${crypto.randomUUID()}.${file.type === 'video/webm' ? 'webm' : 'mp4'}`;
    const { error } = await supabase.storage.from('videos').upload(path, file, { contentType: file.type }); if (error) return ok(error);
    if (r.video_path) await supabase.storage.from('videos').remove([r.video_path]);
    await supabase.from('contract_projects').update({ video_path: path }).eq('id', r.id); ok(null, 'تم رفع الفيديو.'); load();
  };
  return (
    <>
      <div className="acts"><button className="btn" onClick={add}>إضافة مشروع</button></div>
      {rows.length === 0 && <div className="card">لا توجد مشاريع بعد.</div>}
      {rows.map((r) => (
        <details key={r.id} className="card">
          <summary><b>{r.name_ar}</b> <span className="pillst">{lab(CONTRACT_STATUSES, r.status, 'ar')}</span> <span className={`pill ${r.visible && r.publish_consent ? 'published' : 'hidden'}`}>{r.visible && r.publish_consent ? 'ظاهر' : 'غير ظاهر'}</span></summary>
          <div className="row2"><div><label>اسم المشروع (عربي)</label><input value={r.name_ar} onChange={(e) => edit(r.id, { name_ar: e.target.value })} /></div><div><label>Project name (English)</label><input dir="ltr" value={r.name_en} onChange={(e) => edit(r.id, { name_en: e.target.value })} /></div>
            <div><label>الشركة الشريكة (اختياري)</label><select value={r.partner_id || ''} onChange={(e) => edit(r.id, { partner_id: e.target.value })}><option value="">—</option>{partners.map((p) => <option key={p.id} value={p.id}>{p.name_ar}</option>)}</select></div>
            <div><label>اسم العميل/الجهة (يظهر فقط بعد الموافقة)</label><input value={r.client_name} onChange={(e) => edit(r.id, { client_name: e.target.value })} /></div>
            <div><label>المدينة</label><input value={r.city} onChange={(e) => edit(r.id, { city: e.target.value })} /></div>
            <div><label>نوع المشروع</label><select value={r.project_type} onChange={(e) => edit(r.id, { project_type: e.target.value })}>{PROJECT_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
            <div><label>حالة المشروع</label><select value={r.status} onChange={(e) => edit(r.id, { status: e.target.value })}>{CONTRACT_STATUSES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
            <div><label>تاريخ التعاقد/البداية</label><input type="date" dir="ltr" value={r.start_date || ''} onChange={(e) => edit(r.id, { start_date: e.target.value })} /></div>
            <div><label>نطاق الأعمال (عربي)</label><textarea value={r.scope_ar} onChange={(e) => edit(r.id, { scope_ar: e.target.value })} /></div><div><label>Scope (English)</label><textarea dir="ltr" value={r.scope_en} onChange={(e) => edit(r.id, { scope_en: e.target.value })} /></div>
            <div><label>نبذة (عربي)</label><textarea value={r.description_ar} onChange={(e) => edit(r.id, { description_ar: e.target.value })} /></div><div><label>Description (English)</label><textarea dir="ltr" value={r.description_en} onChange={(e) => edit(r.id, { description_en: e.target.value })} /></div></div>
          <label>رابط فيديو (يوتيوب/إنستغرام/تيك توك) أو ارفعي ملفًا</label>
          <div className="row2"><input dir="ltr" value={r.video_url} onChange={(e) => edit(r.id, { video_url: e.target.value })} placeholder="https://" /><input type="file" accept="video/mp4,video/webm" onChange={(e) => upVideo(r, e.target.files[0])} /></div>
          {r.video_path && <small>يوجد فيديو مرفوع.</small>}
          <label>الصور (تُضغط تلقائيًا)</label>
          <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => { upImages(r, [...e.target.files]); e.target.value = ''; }} />
          <div className="imgs" style={{ marginTop: 10 }}>{(imgs[r.id] || []).map((i) => (<div className="imgc" key={i.id}><img src={publicUrl(i.thumb_path || i.path)} alt="" /><div className="acts"><button className="btn sm red" onClick={() => delImage(i)}>حذف</button></div></div>))}</div>
          <label className="chk"><input type="checkbox" checked={r.publish_consent} onChange={(e) => edit(r.id, { publish_consent: e.target.checked })} /> تمت موافقة الجهة المعنية على نشر اسم المشروع/العميل وصوره</label>
          <label className="chk"><input type="checkbox" checked={r.visible} onChange={(e) => edit(r.id, { visible: e.target.checked })} /> ظاهر في الموقع</label>
          <div className="acts"><button className="btn" onClick={() => save(r)}>حفظ</button>{NEXT[r.status] && <button className="btn light" onClick={() => advance(r)}>نقل إلى «{lab(CONTRACT_STATUSES, NEXT[r.status], 'ar')}»</button>}<button className="btn sm red" onClick={() => del(r)}>حذف</button></div>
        </details>))}
    </>
  );
}
