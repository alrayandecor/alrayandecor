'use client';
import { useState, useEffect } from 'react';
import { cities, DEFAULT_CITY } from '@/config/cities';
import { countries, DEFAULT_CC, normalizePhone } from '@/config/countries';
import { readPrize, clearPrize } from '@/lib/wheel';
import { PREFERRED_CONTACT } from '@/config/taxonomy';
import Link from 'next/link';

const MAX = 5 * 1024 * 1024, TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
// أسماء الحقول هنا هي نفسها التي يقرؤها /api/quote: name, cc, phone, city, city_other, service, service_other, details.
export default function QuoteForm({ services, lang, t, defaultService = '', initial = {} }) {
  const f = t.f; const en = lang === 'en';
  const blank = { name: '', cc: DEFAULT_CC, phone: '', city: DEFAULT_CITY, cityOther: '', service: initial.service || defaultService, serviceOther: initial.serviceOther || '', details: initial.details || '', measurements: '', preferred: '', consent: false, website: '' };
  const [v, setV] = useState(blank);
  const [files, setFiles] = useState([]);
  const [errs, setErrs] = useState({});
  const [state, setState] = useState({ s: 'idle', msg: '' });
  const [prize, setPrize] = useState(null); // جائزة عجلة الحظ تُرفق تلقائيًا
  useEffect(() => { const h = () => setPrize(readPrize()); h(); window.addEventListener('rayan-prize', h); return () => window.removeEventListener('rayan-prize', h); }, []);
  const [done, setDone] = useState(null); // { number, waUrl } بعد تأكيد الحفظ
  useEffect(() => { // إن عاد العميل بعد إغلاق واتساب نُظهر طلبه المحفوظ مرة أخرى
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
    if (!normalizePhone(v.cc, v.phone)) e.phone = f.errPhone;
    if (!v.city) e.city = f.errCity;
    if (v.city === 'other' && v.cityOther.trim().length < 2) e.cityOther = f.errCityOther;
    if (!v.service) e.service = f.errService;
    if (v.service === 'other' && v.serviceOther.trim().length < 2) e.serviceOther = f.errServiceOther;
    if (v.details.trim().length < 5) e.details = f.errDetails;
    if (!v.consent) e.consent = f.errConsent;
    return e;
  };
  const submit = async (ev) => {
    ev.preventDefault();
    const e = validate(); setErrs(e);
    if (Object.keys(e).length) return;
    setState({ s: 'sending', msg: '' });
    const fd = new FormData();
    fd.append('name', v.name); fd.append('cc', v.cc); fd.append('phone', v.phone);
    fd.append('city', v.city); fd.append('city_other', v.cityOther);
    fd.append('service', v.service); fd.append('service_other', v.serviceOther);
    fd.append('discount', prize?.code || ''); fd.append('type', 'individual'); fd.append('consent', v.consent ? '1' : ''); fd.append('preferred_contact', v.preferred); fd.append('measurements', v.measurements); fd.append('details', v.details); fd.append('website', v.website); fd.append('lang', lang);
    files.forEach((file) => fd.append('files', file));
    try {
      const r = await fetch('/api/quote', { method: 'POST', body: fd });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok && j.waUrl) { // نجاح فقط بعد تأكيد الخادم أن الطلب حُفظ فعليًا
        const d = { number: j.number, waUrl: j.waUrl, t: Date.now() };
        try { localStorage.setItem('lastQuote', JSON.stringify(d)); } catch {}
        setDone(d); setState({ s: 'ok', msg: f.success }); if (prize) clearPrize();
        // محاولة فتح واتساب بعد تأكيد الحفظ. إن منعها المتصفح يبقى الزر ظاهرًا ليضغطه العميل.
        try { window.open(j.waUrl, '_blank', 'noopener'); } catch {}
        setV({ ...blank, service: defaultService, serviceOther: '', details: '', consent: false }); setFiles([]);
      } else {
        setState({ s: 'err', msg: j.error || f.errServer, debug: j.debug, code: j.code }); // نُبقي بيانات النموذج كما هي
      }
    } catch { setState({ s: 'err', msg: f.errNetwork }); }
  };

  if (done) return (
    <div className="form">
      <div className="successcard" role="status"><span className="tick" aria-hidden="true">✓</span><b>{f.success}</b><span>{f.orderNo}: <b dir="ltr">#{done.number}</b></span></div>
      <p>{f.waNote}</p>
      <a className="btn wa-btn" href={done.waUrl} target="_blank" rel="noopener" style={{ width: '100%' }}>{f.waBtn}</a>
      <button type="button" className="btn dark" style={{ width: '100%', marginTop: 10 }} onClick={() => { try { localStorage.removeItem('lastQuote'); } catch {} setDone(null); setState({ s: 'idle', msg: '' }); }}>{f.newReq}</button>
    </div>
  );
  return (
    <form className="form" onSubmit={submit} noValidate>
      <label htmlFor="q-name">{f.name}</label>
      <input id="q-name" name="name" value={v.name} onChange={set('name')} autoComplete="name" maxLength={100} />
      {errs.name && <div className="err">{errs.name}</div>}

      <label htmlFor="q-phone">{f.phone}</label>
      <div className="phonerow">
        <select name="cc" aria-label={f.cc} value={v.cc} onChange={set('cc')} dir="ltr">
          {countries.map((c) => <option key={c.cc} value={c.cc}>{c.cc} {en ? c.en : c.ar}</option>)}
        </select>
        <input id="q-phone" name="phone" value={v.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel-national" dir="ltr" placeholder="5X XXX XXXX" />
      </div>
      {errs.phone && <div className="err">{errs.phone}</div>}

      <label htmlFor="q-city">{f.city}</label>
      <select id="q-city" name="city" value={v.city} onChange={set('city')}>
        {cities.map(([ar, e]) => <option key={ar} value={ar}>{en ? e : ar}</option>)}
        <option value="other">{f.cityOther}</option>
      </select>
      {v.city === 'other' && (<>
        <label htmlFor="q-city2">{f.cityOtherLabel}</label>
        <input id="q-city2" name="city_other" value={v.cityOther} onChange={set('cityOther')} maxLength={60} />
        {errs.cityOther && <div className="err">{errs.cityOther}</div>}
      </>)}
      {errs.city && <div className="err">{errs.city}</div>}

      <label htmlFor="q-service">{f.service}</label>
      <select id="q-service" name="service" value={v.service} onChange={set('service')}>
        <option value="">{f.choose}</option>
        {services.map((s) => <option key={s.slug} value={s.slug}>{en ? s.title_en : s.title_ar}</option>)}
        <option value="other">{f.other}</option>
      </select>
      {errs.service && <div className="err">{errs.service}</div>}
      {v.service === 'other' && (<>
        <label htmlFor="q-service2">{f.otherLabel}</label>
        <input id="q-service2" name="service_other" value={v.serviceOther} onChange={set('serviceOther')} placeholder={f.otherPh} maxLength={200} />
        {errs.serviceOther && <div className="err">{errs.serviceOther}</div>}
      </>)}

      {prize && <div className="prizechip"><span>{t.attached} <b dir="ltr">{prize.code}</b> ({en ? prize.en : prize.ar})</span><button type="button" onClick={clearPrize}>{t.removeCode}</button></div>}
      <label htmlFor="q-details">{f.details}</label>
      <textarea id="q-details" name="details" value={v.details} onChange={set('details')} placeholder={f.detailsPh} maxLength={2000} />
      {errs.details && <div className="err">{errs.details}</div>}

      <label htmlFor="q-meas">{t.ind2.measurements}</label>
      <input id="q-meas" name="measurements" value={v.measurements} onChange={set('measurements')} maxLength={300} />
      <label htmlFor="q-pref">{t.ind2.preferred}</label>
      <select id="q-pref" name="preferred_contact" value={v.preferred} onChange={set('preferred')}>
        <option value="">—</option>{PREFERRED_CONTACT.map(([k, ar, en2]) => <option key={k} value={k}>{en ? en2 : ar}</option>)}
      </select>
      <label htmlFor="q-files">{f.files}</label>
      <input id="q-files" type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf"
        onChange={(e) => { addFiles([...e.target.files]); e.target.value = ''; }} />
      <div className="hint">{f.hint}</div>
      {errs.files && <div className="err">{errs.files}</div>}
      {files.length > 0 && <ul className="files">{files.map((file, i) => (
        <li key={i}><span>{file.name}</span><button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))}>{f.remove}</button></li>))}</ul>}
      <label className="consent"><input type="checkbox" checked={v.consent} onChange={(e) => setV({ ...v, consent: e.target.checked })} /> <span>{t.ind2.consent} <Link href="/privacy" target="_blank">{t.ind2.privacy}</Link></span></label>
      {errs.consent && <div className="err">{errs.consent}</div>}
      <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={v.website} onChange={set('website')} />
      {state.s === 'err' && <div className="alert bad" role="alert">{state.msg}{state.code && <small dir="ltr" style={{ display: 'block', marginTop: 6, opacity: .8 }}>Code: {state.code}</small>}{state.debug && <small dir="ltr" style={{ display: 'block', marginTop: 8, opacity: .85 }}>[dev] {state.debug}</small>}</div>}
      <button className="btn" type="submit" disabled={state.s === 'sending'} style={{ width: '100%', marginTop: 14 }}>
        {state.s === 'sending' ? f.sending : f.send}
      </button>
    </form>
  );
}
