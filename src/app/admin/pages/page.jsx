'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { CONTENT, HOME_SECTIONS } from '@/config/content';
import { messages } from '@/lib/messages';
import SingleImage from '@/components/SingleImage';

// إدارة الصفحات: نصوص كل صفحة (عربي/إنجليزي)، ترتيب وإظهار أقسام الرئيسية، ورسائل واتساب حسب نوع الزائر.
export default function PagesAdmin() {
  const [tab, setTab] = useState('texts'); const [rows, setRows] = useState({}); const [secs, setSecs] = useState([]); const [texts, setTexts] = useState({}); const [msg, setMsg] = useState(null);
  const [group, setGroup] = useState('الرئيسية');
  const groups = [...new Set(Object.values(CONTENT).map((c) => c.group))];
  const ok = (e, t) => setMsg(e ? { bad: true, t: 'فشل الحفظ: ' + e.message } : { t });
  useEffect(() => { (async () => {
    const a = await supabase.from('site_content').select('*'); if (a.error) setMsg({ bad: true, t: 'تعذّر التحميل: ' + a.error.message + ' (شغّلي supabase/fix-all.sql)' });
    setRows(Object.fromEntries((a.data || []).map((r) => [r.key, r])));
    const b = await supabase.from('site_sections').select('*'); const m = Object.fromEntries((b.data || []).map((r) => [r.key, r]));
    setSecs(HOME_SECTIONS.map(([key, label], i) => ({ key, label, visible: m[key] ? m[key].visible : true, sort_order: m[key] ? m[key].sort_order : i + 1 })).sort((x, y) => x.sort_order - y.sort_order));
    const c = await supabase.from('site_settings').select('texts').eq('id', 1).maybeSingle(); setTexts(c.data?.texts || {});
  })(); }, []);

  const val = (k, l) => (rows[k] ? rows[k][`value_${l}`] : '') ?? '';
  const setVal = (k, l, v) => setRows((r) => ({ ...r, [k]: { ...(r[k] || { key: k, value_ar: '', value_en: '' }), [`value_${l}`]: v } }));
  const saveTexts = async () => {
    const keys = Object.keys(CONTENT).filter((k) => CONTENT[k].group === group && CONTENT[k].type !== 'image');
    const payload = keys.map((k) => ({ key: k, value_ar: val(k, 'ar'), value_en: val(k, 'en'), updated_at: new Date().toISOString() }));
    const { error } = await supabase.from('site_content').upsert(payload); ok(error, `تم حفظ نصوص «${group}». تظهر في الموقع خلال نحو 30 ثانية.`);
  };
  const saveImage = async (k, np) => { setRows((r) => ({ ...r, [k]: { key: k, value_ar: np || '', value_en: '' } })); const { error } = await supabase.from('site_content').upsert({ key: k, value_ar: np || '', value_en: '' }); if (error) ok(error); };
  const move = (i, d) => { const a = [...secs]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setSecs(a.map((s, n) => ({ ...s, sort_order: n + 1 }))); };
  const saveSecs = async () => { const { error } = await supabase.from('site_sections').upsert(secs.map((s) => ({ key: s.key, visible: s.visible, sort_order: s.sort_order }))); ok(error, 'تم حفظ ترتيب الأقسام وإظهارها.'); };
  const saveWa = async () => { const { error } = await supabase.from('site_settings').update({ texts }).eq('id', 1); ok(error, 'تم حفظ رسائل واتساب.'); };
  const keysOfGroup = Object.entries(CONTENT).filter(([, c]) => c.group === group);

  return (
    <>
      <h2>الصفحات والنصوص</h2>
      <div className="tabsbar">{[['texts', 'نصوص الصفحات'], ['sections', 'أقسام الصفحة الرئيسية'], ['wa', 'رسائل واتساب']].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {msg && <div className={`msg ${msg.bad ? 'bad' : 'ok'}`}>{msg.t}</div>}
      {tab === 'texts' && (<>
        <div className="tabsbar">{groups.map((g) => <button key={g} className={group === g ? 'on' : ''} onClick={() => setGroup(g)}>{g}</button>)}</div>
        <p><small>اترك الحقل فارغًا لاستخدام النص الافتراضي. في الحقول متعددة الأسطر: سطر لكل بند. في «القدرات التنفيذية» صيغة السطر الأول: «العنوان|البند الأول». في «القطاعات»: «الاسم::الوصف».</small></p>
        {keysOfGroup.map(([k, c]) => c.type === 'image' ? (
          <div className="card" key={k}><b>{c.label}</b><SingleImage path={rows[k]?.value_ar || null} folder="pages" onChange={(np) => saveImage(k, np)} /></div>
        ) : (
          <div className="card" key={k}><b>{c.label}</b> <small dir="ltr">{k}</small>
            <div className="row2">
              <div><label>العربية</label><textarea value={val(k, 'ar')} placeholder={c.ar} onChange={(e) => setVal(k, 'ar', e.target.value)} style={{ minHeight: c.type === 'lines' ? 140 : 90 }} /></div>
              <div><label>English</label><textarea dir="ltr" value={val(k, 'en')} placeholder={c.en} onChange={(e) => setVal(k, 'en', e.target.value)} style={{ minHeight: c.type === 'lines' ? 140 : 90 }} /></div>
            </div></div>))}
        {keysOfGroup.some(([, c]) => c.type !== 'image') && <div className="acts"><button className="btn" onClick={saveTexts}>حفظ نصوص «{group}»</button></div>}
      </>)}
      {tab === 'sections' && (
        <div className="card"><h3>أقسام الصفحة الرئيسية</h3><p><small>أظهري/أخفي كل قسم وغيّري ترتيبه. (الواجهة العلوية تبقى أولًا دائمًا.)</small></p>
          {secs.map((s, i) => (
            <div className="item" key={s.key}><div className="grow"><b>{s.label}</b></div>
              <label className="chk"><input type="checkbox" checked={s.visible} onChange={(e) => setSecs(secs.map((x) => (x.key === s.key ? { ...x, visible: e.target.checked } : x)))} /> ظاهر</label>
              <button className="btn sm light" onClick={() => move(i, -1)} aria-label="أعلى">▲</button><button className="btn sm light" onClick={() => move(i, 1)} aria-label="أسفل">▼</button></div>))}
          <div className="acts"><button className="btn" onClick={saveSecs}>حفظ الترتيب</button></div></div>)}
      {tab === 'wa' && (
        <div className="card"><h3>رسائل واتساب الجاهزة</h3><p><small>تظهر عند ضغط الزائر على زر واتساب العائم واختيار «فرد» أو «شركة/مشروع»، وفي صفحة التواصل. اترك الحقل فارغًا لاستخدام الرسالة الافتراضية.</small></p>
          {[['individual', 'للأفراد'], ['company', 'للشركات والمشاريع']].map(([k, l]) => (
            <div key={k}><h4>{l}</h4><div className="row2">
              <div><label>العربية</label><textarea value={texts[`wa_${k}_ar`] || ''} placeholder={messages.ar.waMsg[k]} onChange={(e) => setTexts({ ...texts, [`wa_${k}_ar`]: e.target.value })} /></div>
              <div><label>English</label><textarea dir="ltr" value={texts[`wa_${k}_en`] || ''} placeholder={messages.en.waMsg[k]} onChange={(e) => setTexts({ ...texts, [`wa_${k}_en`]: e.target.value })} /></div></div></div>))}
          <div className="acts"><button className="btn" onClick={saveWa}>حفظ الرسائل</button></div></div>)}
    </>
  );
}
