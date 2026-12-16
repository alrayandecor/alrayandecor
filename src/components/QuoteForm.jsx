'use client';
import { useState, useEffect } from 'react';
const MAX = 5 * 1024 * 1024, TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
export default function QuoteForm({ services, lang, t, defaultService = '' }) {
  const f = t.f;
  const [v, setV] = useState({ name: '', phone: '', city: '', service: defaultService, details: '', website: '' });
  const [files, setFiles] = useState([]);
  const [errs, setErrs] = useState({});
  const [state, setState] = useState({ s: 'idle', msg: '' });
  const [done, setDone] = useState(null); // { number, waUrl } بعد تأكيد الحفظ
  useEffect(() => { // إن عاد العميل للموقع بعد إغلاق واتساب نُظهر طلبه المحفوظ مرة أخرى
    try { const x = JSON.parse(localStorage.getItem('lastQuote') || 'null'); if (x && Date.now() - x.t < 86400000) setDone(x); } catch {}
  }, []);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });

  const addFiles = (list) => {
    const next = [...files]; let e = '';
    for (const file of list) {
      if (next.length >= 5) { e = f.errFileCount; break; }
      if (!TYPES.includes(file.type)) { e = f.errFileType; continue; }
      if (file.size > MAX) { e = f.errFileSize; continue; }
      next.push(file);
    }
    setFiles(next); setErrs((x) => ({ ...x, files: e }));
  };
  const validate = () => {
    const e = {};
    if (v.name.trim().length < 2) e.name = f.errName;
    if (!/^[+0-9\s-]{7,20}$/.test(v.phone.trim())) e.phone = f.errPhone;
    if (v.city.trim().length < 2) e.city = f.errCity;
    if (!v.service) e.service = f.errService;
    if (v.details.trim().length < 5) e.details = f.errDetails;
    return e;
  };
  const submit = async (ev) => {
    ev.preventDefault();
    const e = validate(); setErrs(e);
    if (Object.keys(e).length) return;
    setState({ s: 'sending', msg: '' });
    const fd = new FormData();
    Object.entries(v).forEach(([k, val]) => fd.append(k, val));
    fd.append('lang', lang);
    files.forEach((file) => fd.append('files', file));
    try {
      const r = await fetch('/api/quote', { method: 'POST', body: fd });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok && j.waUrl) { // نجاح فقط بعد تأكيد الخادم أن الطلب حُفظ فعليًا
        const d = { number: j.number, waUrl: j.waUrl, t: Date.now() };
        try { localStorage.setItem('lastQuote', JSON.stringify(d)); } catch {}
        setDone(d); setState({ s: 'ok', msg: f.success });
        // محاولة فتح واتساب بعد تأكيد الحفظ. إن منعها المتصفح يبقى الزر ظاهرًا ليضغطه العميل.
        try { window.open(j.waUrl, '_blank', 'noopener'); } catch {}
        setV({ name: '', phone: '', city: '', service: defaultService, details: '', website: '' }); setFiles([]);
      } else {
        setState({ s: 'err', msg: j.error || f.errServer, debug: j.debug }); // نُبقي بيانات النموذج كما هي
      }
    } catch { setState({ s: 'err', msg: f.errNetwork }); }
  };
  if (done) return (
    <div className="form">
      <div className="alert ok" role="status"><b>{f.success}</b><br />{f.orderNo}: <b dir="ltr">#{done.number}</b></div>
      <p>{f.waNote}</p>
      <a className="btn" href={done.waUrl} target="_blank" rel="noopener" style={{ width: '100%', background: 'var(--wa)', borderColor: 'var(--wa)' }}>{f.waBtn}</a>
      <button type="button" className="btn dark" style={{ width: '100%', marginTop: 10 }} onClick={() => { try { localStorage.removeItem('lastQuote'); } catch {} setDone(null); setState({ s: 'idle', msg: '' }); }}>{f.newReq}</button>
    </div>
  );
  return (
    <form className="form" onSubmit={submit} noValidate>
      <label htmlFor="q-name">{f.name}</label>
      <input id="q-name" value={v.name} onChange={set('name')} autoComplete="name" maxLength={100} />
      {errs.name && <div className="err">{errs.name}</div>}
      <label htmlFor="q-phone">{f.phone}</label>
      <input id="q-phone" value={v.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel" dir="ltr" style={{ textAlign: 'start' }} />
      {errs.phone && <div className="err">{errs.phone}</div>}
      <label htmlFor="q-city">{f.city}</label>
      <input id="q-city" value={v.city} onChange={set('city')} autoComplete="address-level2" maxLength={60} />
      {errs.city && <div className="err">{errs.city}</div>}
      <label htmlFor="q-service">{f.service}</label>
      <select id="q-service" value={v.service} onChange={set('service')}>
        <option value="">{f.choose}</option>
        {services.map((s) => <option key={s.slug} value={s.slug}>{lang === 'en' ? s.title_en : s.title_ar}</option>)}
      </select>
      {errs.service && <div className="err">{errs.service}</div>}
      <label htmlFor="q-details">{f.details}</label>
      <textarea id="q-details" value={v.details} onChange={set('details')} placeholder={f.detailsPh} maxLength={2000} />
      {errs.details && <div className="err">{errs.details}</div>}
      <label htmlFor="q-files">{f.files}</label>
      <input id="q-files" type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf"
        onChange={(e) => { addFiles([...e.target.files]); e.target.value = ''; }} />
      <div className="hint">{f.hint}</div>
      {errs.files && <div className="err">{errs.files}</div>}
      {files.length > 0 && <ul className="files">{files.map((file, i) => (
        <li key={i}><span>{file.name}</span><button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))}>{f.remove}</button></li>))}</ul>}
      <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={v.website} onChange={set('website')} />
      {state.s === 'err' && <div className="alert bad" role="alert">{state.msg}{state.debug && <small dir="ltr" style={{ display: 'block', marginTop: 8, opacity: .85 }}>[dev] {state.debug}</small>}</div>}
      <button className="btn" type="submit" disabled={state.s === 'sending'} style={{ width: '100%', marginTop: 12 }}>
        {state.s === 'sending' ? f.sending : f.send}
      </button>
    </form>
  );
}
