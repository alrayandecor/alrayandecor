'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { company } from '@/config/company';
import SingleImage from '@/components/SingleImage';
export default function Settings() {
  const [s, setS] = useState(null); const [msg, setMsg] = useState(null);
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [pwMsg, setPwMsg] = useState(null);
  useEffect(() => { supabase.from('site_settings').select('*').eq('id', 1).maybeSingle().then(({ data }) => setS(data || { id: 1, social: {}, texts: {} })); }, []);
  if (!s) return <p>جارٍ التحميل…</p>;
  const setT = (k) => (e) => setS({ ...s, texts: { ...s.texts, [k]: e.target.value } });
  const setSoc = (k) => (e) => setS({ ...s, social: { ...s.social, [k]: e.target.value } });
  const save = async () => {
    const { error } = await supabase.from('site_settings').update({ hero_image_path: s.hero_image_path, about_image_path: s.about_image_path, email: s.email, social: s.social, texts: s.texts }).eq('id', 1);
    setMsg(error ? { bad: true, t: 'فشل الحفظ: ' + error.message } : { t: 'تم حفظ الإعدادات، وستظهر في الموقع خلال نحو 30 ثانية.' });
  };
  const img = (k) => async (np) => { setS((x) => ({ ...x, [k]: np })); await supabase.from('site_settings').update({ [k]: np }).eq('id', 1); };
  const changePw = async () => {
    if (pw.length < 10) return setPwMsg({ bad: true, t: 'كلمة المرور يجب ألا تقل عن 10 أحرف.' });
    if (pw !== pw2) return setPwMsg({ bad: true, t: 'كلمتا المرور غير متطابقتين.' });
    const { error } = await supabase.auth.updateUser({ password: pw });
    setPwMsg(error ? { bad: true, t: 'فشل التغيير: ' + error.message } : { t: 'تم تغيير كلمة المرور.' }); if (!error) { setPw(''); setPw2(''); }
  };
  const T = ({ k, l, area, dir }) => (<div><label>{l}</label>{area ? <textarea dir={dir} value={s.texts[k] || ''} onChange={setT(k)} /> : <input dir={dir} value={s.texts[k] || ''} onChange={setT(k)} />}</div>);
  return (
    <>
      <h2>إعدادات الشركة</h2>
      <div className="card">
        <h3>بيانات التواصل</h3>
        <p>الهاتف: <b dir="ltr">{company.phoneLocal}</b> · واتساب: <b dir="ltr">{company.phoneIntl}</b> · {company.city.ar}، {company.country.ar}</p>
        <p><small>هذه البيانات مضبوطة في ملف الإعدادات المركزي <code>src/config/company.js</code> لتنعكس على كل الصفحات والأزرار، ولا تُعدَّل من هنا.</small></p>
        <label>البريد الإلكتروني (اختياري)</label><input dir="ltr" type="email" value={s.email || ''} onChange={(e) => setS({ ...s, email: e.target.value })} />
        <div className="cols">
          {['instagram', 'facebook', 'tiktok', 'snapchat', 'x'].map((k) => (<div key={k}><label>رابط {k}</label><input dir="ltr" value={s.social[k] || ''} onChange={setSoc(k)} placeholder="https://" /></div>))}
        </div>
      </div>
      <div className="card"><h3>صورة الواجهة الرئيسية</h3><SingleImage path={s.hero_image_path} folder="site" onChange={img('hero_image_path')} /></div>
      <div className="card"><h3>صورة قسم «من نحن»</h3><SingleImage path={s.about_image_path} folder="site" onChange={img('about_image_path')} /></div>
      <div className="card">
        <h3>النصوص التعريفية (اتركيها فارغة لاستخدام النص الأصلي)</h3>
        <div className="cols">
          <T k="hero_tag_ar" l="عبارة الواجهة (عربي)" area /><T k="hero_tag_en" l="Hero tagline (English)" area dir="ltr" />
          <T k="about1_ar" l="من نحن - الفقرة 1 (عربي)" area /><T k="about1_en" l="About - paragraph 1 (English)" area dir="ltr" />
          <T k="about2_ar" l="من نحن - الفقرة 2 (عربي)" area /><T k="about2_en" l="About - paragraph 2 (English)" area dir="ltr" />
        </div>
      </div>
      <div className="card">
        <h3>التسويق والتتبع</h3>
        <p><small>اتركي الحقل فارغًا لإيقاف الأداة. بعد الحفظ تُفعَّل خلال نحو 30 ثانية. إن فعّلتِ التتبع فقد تحتاجين إلى إشعار الزوار بذلك (تغطيه سياسة الخصوصية بصيغة عامة).</small></p>
        <div className="cols">
          <T k="ga_id" l="معرّف Google Analytics (مثال: G-XXXXXXXXXX)" dir="ltr" />
          <T k="pixel_id" l="معرّف Meta Pixel (أرقام فقط)" dir="ltr" />
        </div>
      </div>
      <div className="card">
        <h3>شريط الثقة والخامات (الصفحة الرئيسية)</h3>
        <p><small>اكتبي أرقامًا ومعلومات صحيحة فقط. عدد المشاريع والخامات لا يظهران في الموقع إلا بعد إدخالهما.</small></p>
        <div className="cols"><T k="stat_projects" l="عدد المشاريع المنفذة (رقم فقط، مثال: 300)" dir="ltr" /></div>
        <div className="cols">
          <T k="materials_ar" l="الخامات المعتمدة (عربي): اسم في كل سطر" area /><T k="materials_en" l="Approved materials (English): one per line" area dir="ltr" />
        </div>
      </div>
      {msg && <div className={`msg ${msg.bad ? 'bad' : 'ok'}`}>{msg.t}</div>}
      <div className="acts"><button className="btn" onClick={save}>حفظ الإعدادات</button></div>
      <div className="card">
        <h3>تغيير كلمة المرور</h3>
        <label>كلمة المرور الجديدة</label><input type="password" autoComplete="new-password" dir="ltr" value={pw} onChange={(e) => setPw(e.target.value)} />
        <label>تأكيد كلمة المرور</label><input type="password" autoComplete="new-password" dir="ltr" value={pw2} onChange={(e) => setPw2(e.target.value)} />
        {pwMsg && <div className={`msg ${pwMsg.bad ? 'bad' : 'ok'}`}>{pwMsg.t}</div>}
        <div className="acts"><button className="btn light" onClick={changePw}>تغيير كلمة المرور</button></div>
      </div>
    </>
  );
}
