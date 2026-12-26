'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase, publicUrl } from '@/lib/supabase';
import { validateImage, processImage, MAX_UPLOAD_MB } from '@/lib/imageTools';
import { PORTFOLIO_CATEGORIES, SECTORS } from '@/config/taxonomy';
import { parseVideoUrl } from '@/lib/video';

function Editor() {
  const router = useRouter(); const params = useSearchParams();
  const existingId = params.get('id');
  const [pid] = useState(() => existingId || crypto.randomUUID());
  const [p, setP] = useState({ title_ar: '', title_en: '', desc_ar: '', desc_en: '', service_id: '', status: 'draft', category: '', sector: '', city: '', scope_ar: '', scope_en: '', show_on_home: false, video_url: '', video_path: '' });
  const [images, setImages] = useState([]); const [removed, setRemoved] = useState([]); // [{id, paths:[], saved}]
  const [services, setServices] = useState([]); const [msg, setMsg] = useState(null);
  const [prog, setProg] = useState(null); const [saving, setSaving] = useState(false); const [loaded, setLoaded] = useState(!existingId);

  useEffect(() => { (async () => {
    const { data: sd } = await supabase.from('services').select('id,title_ar,slug').order('sort_order'); setServices(sd || []);
    if (existingId) {
      const { data, error } = await supabase.from('projects').select('*, project_images(*)').eq('id', existingId).maybeSingle();
      if (error || !data) { setMsg({ bad: true, t: 'تعذّر تحميل المشروع.' }); return; }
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
      } catch (x) { errs.push(`${f.name}: فشل الرفع (${x.message})`); }
    }
    setProg(null);
    setImages((cur) => { const all = [...cur, ...added]; if (all.length && !all.some((x) => x.is_cover)) all[0] = { ...all[0], is_cover: true }; return all; });
    setMsg(errs.length ? { bad: true, t: errs.join(' | ') } : { t: `تم رفع ${added.length} صورة. اضغطي حفظ أو نشر لتثبيت المشروع.` });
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
    } catch (x) { setMsg({ bad: true, t: 'فشل استبدال الصورة: ' + x.message }); }
  };
  const upd = (id, patch) => setImages(images.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const setCover = (id) => setImages(images.map((x) => ({ ...x, is_cover: x.id === id })));
  const move = (i, d) => { const a = [...images]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setImages(a); };
  const del = (img) => {
    if (p.status === 'published' && img.saved && !confirm('هذه الصورة ظاهرة الآن في الموقع والتطبيق. سيتم حذفها عند الحفظ. متابعة؟')) return;
    setRemoved((r) => [...r, { id: img.saved ? img.id : null, paths: [img.path, img.thumb_path].filter(Boolean) }]);
    const rest = images.filter((x) => x.id !== img.id);
    if (img.is_cover && rest.length) rest[0] = { ...rest[0], is_cover: true };
    setImages(rest);
  };

  const save = async (status) => {
    if (!p.service_id) { setMsg({ bad: true, t: 'اختاري الخدمة التابعة للمشروع.' }); return; }
    if (!p.title_ar.trim() && !p.title_en.trim()) { setMsg({ bad: true, t: 'اكتبي اسم المشروع بالعربية أو الإنجليزية.' }); return; }
    if (status === 'published' && images.length === 0) { setMsg({ bad: true, t: 'أضيفي صورة واحدة على الأقل قبل النشر.' }); return; }
    setSaving(true); setMsg(null);
    try {
      if (p.video_url && !parseVideoUrl(p.video_url)) throw new Error('رابط الفيديو غير مدعوم (يوتيوب/إنستغرام/تيك توك).');
      const row = { id: pid, service_id: p.service_id, title_ar: p.title_ar, title_en: p.title_en, desc_ar: p.desc_ar, desc_en: p.desc_en, status, category: p.category, sector: p.sector, city: p.city, scope_ar: p.scope_ar, scope_en: p.scope_en, show_on_home: !!p.show_on_home, video_url: p.video_url || '', video_path: p.video_path || '' };
      const r1 = await supabase.from('projects').upsert(row); if (r1.error) throw r1.error;
      const delIds = removed.filter((x) => x.id).map((x) => x.id);
      if (delIds.length) { const d = await supabase.from('project_images').delete().in('id', delIds); if (d.error) throw d.error; }
      const clr = await supabase.from('project_images').update({ is_cover: false }).eq('project_id', pid); if (clr.error) throw clr.error;
      if (images.length) {
        const rows = images.map((x, i) => ({ id: x.id, project_id: pid, path: x.path, thumb_path: x.thumb_path, alt_ar: x.alt_ar, alt_en: x.alt_en, sort_order: i, is_cover: x.is_cover, kind: x.kind || 'normal' }));
        const r2 = await supabase.from('project_images').upsert(rows); if (r2.error) throw r2.error;
      }
      const toRemove = removed.flatMap((x) => x.paths); // لا نحذف الملفات إلا بعد نجاح حفظ قاعدة البيانات
      if (toRemove.length) await supabase.storage.from('media').remove(toRemove);
      setRemoved([]); setP({ ...p, status }); setImages(images.map((x) => ({ ...x, saved: true })));
      setMsg({ t: status === 'published' ? 'تم النشر. المشروع ظاهر الآن في الموقع والتطبيق.' : 'تم الحفظ كمسودة (غير ظاهر للزوار).' });
      if (!existingId) router.replace(`/admin/projects/edit?id=${pid}`);
    } catch (x) { setMsg({ bad: true, t: 'فشل الحفظ: ' + (x.message || 'خطأ غير معروف') + '. بياناتك ما زالت في الصفحة.' }); }
    setSaving(false);
  };

  if (!loaded) return <p>جارٍ التحميل…</p>;
  const cover = images.find((x) => x.is_cover);
  return (
    <>
      <h2>{existingId ? 'تعديل مشروع' : 'إضافة مشروع جديد'}</h2>
      <div className="card">
        <div className="cols">
          <div><label>اسم المشروع (عربي)</label><input value={p.title_ar} onChange={set('title_ar')} /></div>
          <div><label>Project name (English)</label><input value={p.title_en} onChange={set('title_en')} dir="ltr" /></div>
        </div>
        <label>الخدمة التابعة له</label>
        <select value={p.service_id} onChange={set('service_id')}><option value="">اختاري الخدمة</option>{services.map((s) => <option key={s.id} value={s.id}>{s.title_ar}</option>)}</select>
        <div className="cols">
          <div><label>التصنيف في سابقة الأعمال</label><select value={p.category || ''} onChange={set('category')}><option value="">—</option>{PORTFOLIO_CATEGORIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <div><label>القطاع</label><select value={p.sector || ''} onChange={set('sector')}><option value="">—</option>{SECTORS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        </div>
        <div className="cols">
          <div><label>المدينة</label><input value={p.city || ''} onChange={set('city')} /></div>
          <div><label className="chk" style={{ marginTop: 34 }}><input type="checkbox" checked={!!p.show_on_home} onChange={(e) => setP({ ...p, show_on_home: e.target.checked })} /> إظهار في معرض الصفحة الرئيسية</label></div>
        </div>
        <div className="cols">
          <div><label>نطاق التنفيذ (عربي)</label><input value={p.scope_ar || ''} onChange={set('scope_ar')} /></div><div><label>Execution scope (English)</label><input dir="ltr" value={p.scope_en || ''} onChange={set('scope_en')} /></div>
        </div>
        <div className="cols">
          <div><label>رابط فيديو (يوتيوب/إنستغرام/تيك توك)</label><input dir="ltr" value={p.video_url || ''} onChange={set('video_url')} placeholder="https://" /></div>
          <div><label>أو رفع فيديو MP4/WebM (حتى 50MB){p.video_path ? ' — يوجد فيديو مرفوع' : ''}</label><input type="file" accept="video/mp4,video/webm" onChange={async (e) => {
            const f = e.target.files[0]; e.target.value = ''; if (!f) return;
            if (!['video/mp4', 'video/webm'].includes(f.type) || f.size > 50 * 1024 * 1024) return setMsg({ bad: true, t: 'الفيديو يجب أن يكون MP4 أو WebM وبحجم أقصاه 50 ميجابايت. للفيديوهات الأكبر استخدمي رابط يوتيوب.' });
            const path = `projects/${pid}/${crypto.randomUUID()}.${f.type === 'video/webm' ? 'webm' : 'mp4'}`; const { error } = await supabase.storage.from('videos').upload(path, f, { contentType: f.type });
            if (error) return setMsg({ bad: true, t: 'فشل رفع الفيديو: ' + error.message }); setP((x) => ({ ...x, video_path: path })); setMsg({ t: 'تم رفع الفيديو. اضغطي حفظ/نشر لتثبيته.' }); }} /></div>
        </div>
        <div className="cols">
          <div><label>وصف المشروع (عربي)</label><textarea value={p.desc_ar} onChange={set('desc_ar')} /></div>
          <div><label>Description (English)</label><textarea value={p.desc_en} onChange={set('desc_en')} dir="ltr" /></div>
        </div>
      </div>

      <div className="card">
        <h3>الصور</h3>
        <p><small>JPEG أو PNG أو WebP، حتى {MAX_UPLOAD_MB} ميجابايت للصورة. تُضغط وتُحسَّن تلقائيًا. من الهاتف يمكنك اختيار الصور من المعرض أو التقاط صورة بالكاميرا.</small></p>
        <label className="btn" style={{ cursor: 'pointer', margin: 0 }}>رفع صور (واحدة أو عدة صور)
          <input type="file" multiple accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { upload(e.target.files); e.target.value = ''; }} /></label>
        {prog && <div style={{ marginTop: 10 }}>جارٍ رفع {prog.i} من {prog.n}: {prog.name}<div className="bar"><i style={{ width: `${((prog.i - 1) / prog.n) * 100}%` }} /></div></div>}
        <div className="imgs" style={{ marginTop: 14 }}>
          {images.map((im, i) => (
            <div key={im.id} className={`imgc ${im.is_cover ? 'cover' : ''}`}>
              <img src={publicUrl(im.thumb_path || im.path)} alt={im.alt_ar} />
              <label>نص بديل (عربي)</label><input value={im.alt_ar} onChange={(e) => upd(im.id, { alt_ar: e.target.value })} />
              <label>Alt text (English)</label><input value={im.alt_en} onChange={(e) => upd(im.id, { alt_en: e.target.value })} dir="ltr" />
              <label>نوع الصورة</label><select value={im.kind || 'normal'} onChange={(e) => upd(im.id, { kind: e.target.value })}><option value="normal">عادية</option><option value="before">قبل</option><option value="after">بعد</option></select>
              <div className="acts">
                <button type="button" className="btn sm light" onClick={() => setCover(im.id)}>{im.is_cover ? '★ رئيسية' : 'اجعلها رئيسية'}</button>
                <button type="button" className="btn sm light" onClick={() => move(i, -1)}>◀</button>
                <button type="button" className="btn sm light" onClick={() => move(i, 1)}>▶</button>
                <label className="btn sm light" style={{ margin: 0, cursor: 'pointer' }}>استبدال<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { if (e.target.files[0]) replace(im, e.target.files[0]); e.target.value = ''; }} /></label>
                <button type="button" className="btn sm red" onClick={() => del(im)}>حذف</button>
              </div>
            </div>))}
        </div>
      </div>

      <div className="card">
        <h3>معاينة</h3>
        <div className="item">{cover ? <img src={publicUrl(cover.thumb_path || cover.path)} alt="" /> : <div className="nothumb" />}
          <div className="grow"><b>{p.title_ar || p.title_en || '(بدون اسم)'}</b><br /><small>{services.find((s) => s.id === p.service_id)?.title_ar || 'الخدمة غير محددة'} · {images.length} صورة</small></div>
          <span className={`pill ${p.status}`}>{{ published: 'منشور', draft: 'مسودة', hidden: 'مخفي' }[p.status]}</span></div>
      </div>

      {msg && <div className={`msg ${msg.bad ? 'bad' : 'ok'}`} role="status">{msg.t}</div>}
      <div className="acts">
        <button className="btn" disabled={saving} onClick={() => save('published')}>{saving ? 'جارٍ الحفظ…' : 'نشر'}</button>
        <button className="btn light" disabled={saving} onClick={() => save('draft')}>حفظ كمسودة</button>
        {p.status === 'published' && <button className="btn light" disabled={saving} onClick={() => save('hidden')}>إخفاء دون حذف</button>}
        <button className="btn light" onClick={() => router.push('/admin/projects')}>رجوع للقائمة</button>
      </div>
    </>
  );
}
export default function Page() { return <Suspense fallback={<p>جارٍ التحميل…</p>}><Editor /></Suspense>; }
