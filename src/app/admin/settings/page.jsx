export const runtime = 'edge';
'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { company } from '@/config/company';
import SingleImage from '@/components/SingleImage';
export default function Settings() {
  const [s, setS] = useState(null); const [msg, setMsg] = useState(null);
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [pwMsg, setPwMsg] = useState(null);
  useEffect(() => { supabase.from('site_settings').select('*').eq('id', 1).maybeSingle().then(({ data }) => setS(data || { id: 1, social: {}, texts: {} })); }, []);
  if (!s) return <p>Ø¬Ø§Ø±Ù Ø§Ù„ØªØ­Ù…ÙŠÙ„â€¦</p>;
  const setT = (k) => (e) => setS({ ...s, texts: { ...s.texts, [k]: e.target.value } });
  const setSoc = (k) => (e) => setS({ ...s, social: { ...s.social, [k]: e.target.value } });
  const save = async () => {
    const { error } = await supabase.from('site_settings').update({ hero_image_path: s.hero_image_path, about_image_path: s.about_image_path, email: s.email, social: s.social, texts: s.texts }).eq('id', 1);
    setMsg(error ? { bad: true, t: 'ÙØ´Ù„ Ø§Ù„Ø­ÙØ¸: ' + error.message } : { t: 'ØªÙ… Ø­ÙØ¸ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§ØªØŒ ÙˆØ³ØªØ¸Ù‡Ø± ÙÙŠ Ø§Ù„Ù…ÙˆÙ‚Ø¹ Ø®Ù„Ø§Ù„ Ù†Ø­Ùˆ 30 Ø«Ø§Ù†ÙŠØ©.' });
  };
  const img = (k) => async (np) => { setS((x) => ({ ...x, [k]: np })); await supabase.from('site_settings').update({ [k]: np }).eq('id', 1); };
  const changePw = async () => {
    if (pw.length < 10) return setPwMsg({ bad: true, t: 'ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± ÙŠØ¬Ø¨ Ø£Ù„Ø§ ØªÙ‚Ù„ Ø¹Ù† 10 Ø£Ø­Ø±Ù.' });
    if (pw !== pw2) return setPwMsg({ bad: true, t: 'ÙƒÙ„Ù…ØªØ§ Ø§Ù„Ù…Ø±ÙˆØ± ØºÙŠØ± Ù…ØªØ·Ø§Ø¨Ù‚ØªÙŠÙ†.' });
    const { error } = await supabase.auth.updateUser({ password: pw });
    setPwMsg(error ? { bad: true, t: 'ÙØ´Ù„ Ø§Ù„ØªØºÙŠÙŠØ±: ' + error.message } : { t: 'ØªÙ… ØªØºÙŠÙŠØ± ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±.' }); if (!error) { setPw(''); setPw2(''); }
  };
  const T = ({ k, l, area, dir }) => (<div><label>{l}</label>{area ? <textarea dir={dir} value={s.texts[k] || ''} onChange={setT(k)} /> : <input dir={dir} value={s.texts[k] || ''} onChange={setT(k)} />}</div>);
  return (
    <>
      <h2>Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ø´Ø±ÙƒØ©</h2>
      <div className="card">
        <h3>Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„ØªÙˆØ§ØµÙ„</h3>
        <p>Ø§Ù„Ù‡Ø§ØªÙ: <b dir="ltr">{company.phoneLocal}</b> Â· ÙˆØ§ØªØ³Ø§Ø¨: <b dir="ltr">{company.phoneIntl}</b> Â· {company.city.ar}ØŒ {company.country.ar}</p>
        <p><small>Ù‡Ø°Ù‡ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ù…Ø¶Ø¨ÙˆØ·Ø© ÙÙŠ Ù…Ù„Ù Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ù…Ø±ÙƒØ²ÙŠ <code>src/config/company.js</code> Ù„ØªÙ†Ø¹ÙƒØ³ Ø¹Ù„Ù‰ ÙƒÙ„ Ø§Ù„ØµÙØ­Ø§Øª ÙˆØ§Ù„Ø£Ø²Ø±Ø§Ø±ØŒ ÙˆÙ„Ø§ ØªÙØ¹Ø¯ÙŽÙ‘Ù„ Ù…Ù† Ù‡Ù†Ø§.</small></p>
        <label>Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ (Ø§Ø®ØªÙŠØ§Ø±ÙŠ)</label><input dir="ltr" type="email" value={s.email || ''} onChange={(e) => setS({ ...s, email: e.target.value })} />
        <div className="cols">
          {['instagram', 'facebook', 'tiktok', 'snapchat', 'x'].map((k) => (<div key={k}><label>Ø±Ø§Ø¨Ø· {k}</label><input dir="ltr" value={s.social[k] || ''} onChange={setSoc(k)} placeholder="https://" /></div>))}
        </div>
      </div>
      <div className="card"><h3>ØµÙˆØ±Ø© Ø§Ù„ÙˆØ§Ø¬Ù‡Ø© Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠØ©</h3><SingleImage path={s.hero_image_path} folder="site" onChange={img('hero_image_path')} /></div>
      <div className="card"><h3>ØµÙˆØ±Ø© Ù‚Ø³Ù… Â«Ù…Ù† Ù†Ø­Ù†Â»</h3><SingleImage path={s.about_image_path} folder="site" onChange={img('about_image_path')} /></div>
      <div className="card">
        <h3>Ø§Ù„Ù†ØµÙˆØµ Ø§Ù„ØªØ¹Ø±ÙŠÙÙŠØ© (Ø§ØªØ±ÙƒÙŠÙ‡Ø§ ÙØ§Ø±ØºØ© Ù„Ø§Ø³ØªØ®Ø¯Ø§Ù… Ø§Ù„Ù†Øµ Ø§Ù„Ø£ØµÙ„ÙŠ)</h3>
        <div className="cols">
          <T k="hero_tag_ar" l="Ø¹Ø¨Ø§Ø±Ø© Ø§Ù„ÙˆØ§Ø¬Ù‡Ø© (Ø¹Ø±Ø¨ÙŠ)" area /><T k="hero_tag_en" l="Hero tagline (English)" area dir="ltr" />
          <T k="about1_ar" l="Ù…Ù† Ù†Ø­Ù† - Ø§Ù„ÙÙ‚Ø±Ø© 1 (Ø¹Ø±Ø¨ÙŠ)" area /><T k="about1_en" l="About - paragraph 1 (English)" area dir="ltr" />
          <T k="about2_ar" l="Ù…Ù† Ù†Ø­Ù† - Ø§Ù„ÙÙ‚Ø±Ø© 2 (Ø¹Ø±Ø¨ÙŠ)" area /><T k="about2_en" l="About - paragraph 2 (English)" area dir="ltr" />
        </div>
      </div>
      {msg && <div className={`msg ${msg.bad ? 'bad' : 'ok'}`}>{msg.t}</div>}
      <div className="acts"><button className="btn" onClick={save}>Ø­ÙØ¸ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª</button></div>
      <div className="card">
        <h3>ØªØºÙŠÙŠØ± ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±</h3>
        <label>ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø©</label><input type="password" autoComplete="new-password" dir="ltr" value={pw} onChange={(e) => setPw(e.target.value)} />
        <label>ØªØ£ÙƒÙŠØ¯ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±</label><input type="password" autoComplete="new-password" dir="ltr" value={pw2} onChange={(e) => setPw2(e.target.value)} />
        {pwMsg && <div className={`msg ${pwMsg.bad ? 'bad' : 'ok'}`}>{pwMsg.t}</div>}
        <div className="acts"><button className="btn light" onClick={changePw}>ØªØºÙŠÙŠØ± ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±</button></div>
      </div>
    </>
  );
}

