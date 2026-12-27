'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { parseVideoUrl } from '@/lib/video';
import SingleImage from '@/components/SingleImage';

// إدارة آراء العملاء (حقيقية فقط) وباقات الصيانة والضمان.
export default function Content() {
  const [vids, setVids] = useState([]); const [nv, setNv] = useState({ url: '', title_ar: '', title_en: '' });
  const [tes, setTes] = useState([]); const [plans, setPlans] = useState([]); const [msg, setMsg] = useState(null);
  const [nw, setNw] = useState({ name: '', subtitle_ar: '', subtitle_en: '', text_ar: '', text_en: '' });
  const [about, setAbout] = useState(undefined); // undefined = لم تُحمَّل بعد
  // نرمي الخطأ عند فشل الحفظ حتى لا تُحذف الصورة القديمة من التخزين
  const saveAbout = async (path) => {
    const { data, error } = await supabase.from('site_settings').update({ about_image_path: path }).eq('id', 1).select('id');
    if (error) throw error;
    if (!data?.length) throw new Error('لم يُحفظ التغيير. تأكدي من صلاحيتك ومن تشغيل supabase/fix-all.sql.');
    setAbout(path);
    setMsg({ t: path ? 'تم حفظ صورة «من نحن»، وستظهر في الموقع خلال نحو 30 ثانية.' : 'تم حذف صورة «من نحن».' });
  };
  const load = async () => {
    const s = await supabase.from('site_settings').select('about_image_path').eq('id', 1).maybeSingle();
    if (!s.error) setAbout(s.data?.about_image_path || null);
    const a = await supabase.from('testimonials').select('*').order('created_at', { ascending: false });
    const b = await supabase.from('maintenance_plans').select('*').order('sort_order');
    if (a.error || b.error) setMsg({ bad: true, t: 'تعذّر التحميل: ' + (a.error?.message || b.error?.message) + ' (هل شغّلتِ supabase/migration-002.sql؟)' });
    setTes(a.data || []); setPlans(b.data || []);
    const c = await supabase.from('videos').select('*').order('created_at', { ascending: false }); setVids(c.data || []);
  };
  useEffect(() => { load(); }, []);
  const lines = (s) => s.split('\n');
  const clean = (a) => a.map((x) => x.trim()).filter(Boolean);
  const ok = (e, t) => setMsg(e ? { bad: true, t: 'فشل: ' + e.message } : { t });

  const addT = async () => {
    if (!nw.name.trim() || !(nw.text_ar.trim() || nw.text_en.trim())) return setMsg({ bad: true, t: 'اكتبي اسم العميل ونص رأيه (حقيقي وبموافقته).' });
    const { error } = await supabase.from('testimonials').insert({ ...nw, status: 'published' });
    ok(error, 'تمت إضافة الرأي.'); if (!error) { setNw({ name: '', subtitle_ar: '', subtitle_en: '', text_ar: '', text_en: '' }); load(); }
  };
  const setStatus = async (x, status) => { const { error } = await supabase.from('testimonials').update({ status }).eq('id', x.id); ok(error, 'تم التحديث.'); load(); };
  const delT = async (x) => { if (!confirm('حذف هذا الرأي نهائيًا؟')) return; const { error } = await supabase.from('testimonials').delete().eq('id', x.id); ok(error, 'تم الحذف.'); load(); };
  const addV = async () => {
    const p = parseVideoUrl(nv.url);
    if (!p) return setMsg({ bad: true, t: 'الرابط غير مدعوم. استخدمي رابط فيديو كامل من يوتيوب أو إنستغرام (post/reel) أو تيك توك (…/video/رقم). الروابط المختصرة لتيك توك غير مدعومة.' });
    const { error } = await supabase.from('videos').insert({ url: nv.url.trim(), platform: p.platform, external_id: p.external_id, title_ar: nv.title_ar, title_en: nv.title_en, status: 'published' });
    ok(error, 'تمت إضافة الفيديو ونشره.'); if (!error) { setNv({ url: '', title_ar: '', title_en: '' }); load(); }
  };
  const vStatus = async (x, status) => { const { error } = await supabase.from('videos').update({ status }).eq('id', x.id); ok(error, 'تم التحديث.'); load(); };
  const delV = async (x) => { if (!confirm('حذف هذا الفيديو؟')) return; const { error } = await supabase.from('videos').delete().eq('id', x.id); ok(error, 'تم الحذف.'); load(); };
  const editPlan = (id, patch) => setPlans(plans.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const savePlan = async (p) => {
    const { error } = await supabase.from('maintenance_plans').update({ name_ar: p.name_ar, name_en: p.name_en, audience_ar: p.audience_ar, audience_en: p.audience_en,
      features_ar: clean(p.features_ar), features_en: clean(p.features_en), highlight: p.highlight, published: p.published }).eq('id', p.id);
    ok(error, 'تم حفظ الباقة.');
  };
  const addPlan = async () => {
    const { error } = await supabase.from('maintenance_plans').insert({ name_ar: 'باقة جديدة', sort_order: plans.length + 1, published: false });
    ok(error, 'تمت إضافة باقة (غير منشورة). عدّليها ثم فعّلي النشر.'); load();
  };

  return (
    <>
      <h2>إدارة المحتوى</h2>
      {msg && <div className={`msg ${msg.bad ? 'bad' : 'ok'}`}>{msg.t}</div>}

      <div className="card">
        <h3>صورة قسم «من نحن»</h3>
        <p><small>تظهر أسفل قسم «من نحن» في الصفحة الرئيسية. يُفضَّل صورة أفقية، وقد تُقص أطرافها لتناسب الشاشة.</small></p>
        {about === undefined ? <p>جارٍ التحميل…</p> : <SingleImage path={about} folder="site" onChange={saveAbout} emptyText="لا توجد صورة (المساحة مخفية في الموقع)." confirmText="حذف صورة «من نحن» نهائيًا؟" />}
      </div>

      <div className="card">
        <h3>معرض الفيديوهات</h3>
        <p><small>الصقي رابط الفيديو (يوتيوب أو إنستغرام أو تيك توك). يظهر في الموقع بتحميل كسول: لا يُحمَّل المشغّل إلا عند الضغط. القسم يظهر في الصفحة الرئيسية فقط إذا وُجد فيديو منشور.</small></p>
        <div className="cols">
          <div><label>رابط الفيديو</label><input dir="ltr" value={nv.url} onChange={(e) => setNv({ ...nv, url: e.target.value })} placeholder="https://www.youtube.com/watch?v=…" /></div>
          <div><label>عنوان (عربي)</label><input value={nv.title_ar} onChange={(e) => setNv({ ...nv, title_ar: e.target.value })} /></div>
          <div><label>Title (English)</label><input dir="ltr" value={nv.title_en} onChange={(e) => setNv({ ...nv, title_en: e.target.value })} /></div>
        </div>
        <div className="acts"><button className="btn" onClick={addV}>إضافة الفيديو</button></div>
        <div className="tbl">
          {vids.length === 0 && <p>لا توجد فيديوهات بعد.</p>}
          {vids.map((x) => (
            <div className="item" key={x.id}>
              <div className="grow"><b>{x.title_ar || x.title_en || x.platform}</b> <span className={`pill ${x.status === 'published' ? 'published' : 'hidden'}`}>{x.status === 'published' ? 'منشور' : 'مخفي'}</span> <small dir="ltr">{x.platform}</small><br /><small dir="ltr" style={{ wordBreak: 'break-all' }}>{x.url}</small></div>
              <button className="btn sm light" onClick={() => vStatus(x, x.status === 'published' ? 'hidden' : 'published')}>{x.status === 'published' ? 'إخفاء' : 'نشر'}</button>
              <button className="btn sm red" onClick={() => delV(x)}>حذف</button>
            </div>))}
        </div>
      </div>

      <div className="card">
        <h3>آراء العملاء</h3>
        <p><small>أضيفي آراء حقيقية فقط وبموافقة أصحابها. لا توجد آراء افتراضية في الموقع؛ القسم يعرض دعوة لمشاركة الرأي حتى تضيفي أول رأي.</small></p>
        <div className="cols">
          <div><label>اسم العميل</label><input value={nw.name} onChange={(e) => setNw({ ...nw, name: e.target.value })} /></div>
          <div><label>الصفة / المدينة (عربي)</label><input value={nw.subtitle_ar} onChange={(e) => setNw({ ...nw, subtitle_ar: e.target.value })} /></div>
          <div><label>نص الرأي (عربي)</label><textarea value={nw.text_ar} onChange={(e) => setNw({ ...nw, text_ar: e.target.value })} /></div>
          <div><label>Review text (English)</label><textarea dir="ltr" value={nw.text_en} onChange={(e) => setNw({ ...nw, text_en: e.target.value })} /></div>
        </div>
        <div className="acts"><button className="btn" onClick={addT}>إضافة الرأي ونشره</button></div>
        <div className="tbl">
          {tes.length === 0 && <p>لا توجد آراء بعد.</p>}
          {tes.map((x) => (
            <div className="item" key={x.id}>
              <div className="grow"><b>{x.name}</b> <span className={`pill ${x.status === 'published' ? 'published' : 'hidden'}`}>{x.status === 'published' ? 'منشور' : 'مخفي'}</span><br /><small>{x.text_ar || x.text_en}</small></div>
              <button className="btn sm light" onClick={() => setStatus(x, x.status === 'published' ? 'hidden' : 'published')}>{x.status === 'published' ? 'إخفاء' : 'نشر'}</button>
              <button className="btn sm red" onClick={() => delT(x)}>حذف</button>
            </div>))}
        </div>
      </div>

      <div className="card">
        <h3>باقات الصيانة والضمان</h3>
        <p><small>النصوص الافتراضية عامة وبدون أسعار أو مدد. عدّلي كل باقة بما تلتزمين به فعلًا (عدد الزيارات، المدة، الشروط).</small></p>
        {plans.map((p) => (
          <details key={p.id} className="card">
            <summary><b>{p.name_ar}</b> {!p.published && <span className="pill hidden">غير منشورة</span>}</summary>
            <div className="cols">
              <div><label>اسم الباقة (عربي)</label><input value={p.name_ar} onChange={(e) => editPlan(p.id, { name_ar: e.target.value })} /></div>
              <div><label>Plan name (English)</label><input dir="ltr" value={p.name_en} onChange={(e) => editPlan(p.id, { name_en: e.target.value })} /></div>
              <div><label>لمن؟ (عربي)</label><input value={p.audience_ar} onChange={(e) => editPlan(p.id, { audience_ar: e.target.value })} /></div>
              <div><label>Audience (English)</label><input dir="ltr" value={p.audience_en} onChange={(e) => editPlan(p.id, { audience_en: e.target.value })} /></div>
              <div><label>المزايا (سطر لكل ميزة)</label><textarea value={p.features_ar.join('\n')} onChange={(e) => editPlan(p.id, { features_ar: lines(e.target.value) })} /></div>
              <div><label>Features (one per line)</label><textarea dir="ltr" value={p.features_en.join('\n')} onChange={(e) => editPlan(p.id, { features_en: lines(e.target.value) })} /></div>
            </div>
            <label><input type="checkbox" style={{ width: 'auto', minHeight: 0 }} checked={p.highlight} onChange={(e) => editPlan(p.id, { highlight: e.target.checked })} /> باقة مميزة (شارة «الأشمل»)</label>
            <label><input type="checkbox" style={{ width: 'auto', minHeight: 0 }} checked={p.published} onChange={(e) => editPlan(p.id, { published: e.target.checked })} /> منشورة في الموقع</label>
            <div className="acts"><button className="btn" onClick={() => savePlan(p)}>حفظ الباقة</button></div>
          </details>))}
        <div className="acts"><button className="btn light" onClick={addPlan}>إضافة باقة</button></div>
      </div>
    </>
  );
}
