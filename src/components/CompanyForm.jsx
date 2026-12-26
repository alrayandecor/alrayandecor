'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { cities, DEFAULT_CITY } from '@/config/cities';
import { countries, DEFAULT_CC, normalizePhone } from '@/config/countries';
import { PROJECT_TYPES, COOPERATION_TYPES } from '@/config/taxonomy';
import { readPrize, clearPrize } from '@/lib/wheel';

const MAX = 10 * 1024 * 1024, EXT = ['pdf', 'xlsx', 'xls', 'docx', 'doc', 'jpg', 'jpeg', 'png', 'webp'];
// نموذج الشركات والمشاريع: يحفظ الطلب في CRM مع المرفقات (مخططات PDF، جداول كميات Excel، مواصفات، صور).
export default function CompanyForm({ lang, t }) {
  const f = t.f, c = t.co; const en = lang === 'en';
  const blank = { company_name: '', contact_person: '', job_title: '', cc: DEFAULT_CC, phone: '', email: '', project_name: '', project_location: '', city: DEFAULT_CITY, cityOther: '',
    project_type: '', scope: '', cooperation_type: '', budget: '', start_date: '', delivery_date: '', details: '', notes: '', consent: false, website: '' };
  const [v, setV] = useState(blank); const [files, setFiles] = useState([]); const [errs, setErrs] = useState({});
  const [state, setState] = useState({ s: 'idle' }); const [done, setDone] = useState(null); const [prize, setPrize] = useState(null);
  useEffect(() => { const h = () => setPrize(readPrize()); h(); window.addEventListener('rayan-prize', h); return () => window.removeEventListener('rayan-prize', h); }, []);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });

  const addFiles = (list) => {
    const next = [...files]; let e = '';
    for (const file of list) {
      const ext = file.name.split('.').pop().toLowerCase();
      if (next.length >= 8) { e = c.hint; break; }
      if (!EXT.includes(ext)) { e = f.errFileType; continue; }
      if (file.size > MAX) { e = f.errFileSize; continue; }
      next.push(file);
    }
    setFiles(next); setErrs((x) => ({ ...x, files: e }));
  };
  const validate = () => {
    const e = {};
    if (v.company_name.trim().length < 2) e.company_name = f.errCompany;
    if (v.contact_person.trim().length < 2) e.contact_person = f.errContact;
    if (!normalizePhone(v.cc, v.phone)) e.phone = f.errPhone;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email.trim())) e.email = f.errEmail;
    if (v.project_name.trim().length < 2) e.project_name = f.errProject;
    if (v.city === 'other' && v.cityOther.trim().length < 2) e.cityOther = f.errCityOther;
    if (!v.project_type) e.project_type = f.errProjectType;
    if (v.scope.trim().length < 3) e.scope = f.errScope;
    if (!v.cooperation_type) e.cooperation_type = f.errCooperation;
    if (v.details.trim().length < 5) e.details = f.errDetails;
    if (!v.consent) e.consent = f.errConsent;
    return e;
  };
  const submit = async (ev) => {
    ev.preventDefault(); const e = validate(); setErrs(e);
    if (Object.keys(e).length) { document.querySelector('.coform .err')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    setState({ s: 'sending' });
    const fd = new FormData();
    fd.append('type', 'company'); fd.append('lang', lang); fd.append('consent', '1'); fd.append('discount', prize?.code || '');
    ['company_name', 'contact_person', 'job_title', 'cc', 'phone', 'email', 'project_name', 'project_location', 'city', 'project_type', 'scope', 'cooperation_type', 'budget', 'start_date', 'delivery_date', 'details', 'notes', 'website']
      .forEach((k) => fd.append(k, v[k])); fd.append('city_other', v.cityOther);
    files.forEach((file) => fd.append('files', file));
    try {
      const r = await fetch('/api/quote', { method: 'POST', body: fd }); const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok && j.waUrl) {
        setDone({ number: j.number, waUrl: j.waUrl }); setState({ s: 'ok' }); if (prize) clearPrize();
        try { window.open(j.waUrl, '_blank', 'noopener'); } catch {}
        setV(blank); setFiles([]);
      } else setState({ s: 'err', msg: j.error || f.errServer, code: j.code, debug: j.debug });
    } catch { setState({ s: 'err', msg: f.errNetwork }); }
  };

  if (done) return (
    <div className="form">
      <div className="successcard" role="status"><span className="tick" aria-hidden="true">✓</span><b>{f.success}</b><span>{f.orderNo}: <b dir="ltr">#{done.number}</b></span></div>
      <p>{f.waNote}</p>
      <a className="btn wa-btn" href={done.waUrl} target="_blank" rel="noopener" style={{ width: '100%' }}>{f.waBtn}</a>
      <button type="button" className="btn dark" style={{ width: '100%', marginTop: 10 }} onClick={() => { setDone(null); setState({ s: 'idle' }); }}>{f.newReq}</button>
    </div>
  );
  const Fld = ({ k, label, type = 'text', ph, max = 150, dir }) => (<>
    <label htmlFor={`c-${k}`}>{label}</label>
    <input id={`c-${k}`} name={k} type={type} value={v[k]} onChange={set(k)} maxLength={max} placeholder={ph} dir={dir} />
    {errs[k] && <div className="err">{errs[k]}</div>}
  </>);
  return (
    <form className="form coform" onSubmit={submit} noValidate>
      <div className="grid2">
        <div>{Fld({ k: 'company_name', label: c.company })}</div>
        <div>{Fld({ k: 'contact_person', label: c.contact, max: 100 })}</div>
        <div>{Fld({ k: 'job_title', label: c.jobTitle, max: 100 })}</div>
        <div>{Fld({ k: 'email', label: c.email, type: 'email', dir: 'ltr' })}</div>
      </div>
      <label htmlFor="c-phone">{f.phone}</label>
      <div className="phonerow">
        <select name="cc" aria-label={f.cc} value={v.cc} onChange={set('cc')} dir="ltr">{countries.map((x) => <option key={x.cc} value={x.cc}>{x.cc} {en ? x.en : x.ar}</option>)}</select>
        <input id="c-phone" name="phone" value={v.phone} onChange={set('phone')} inputMode="tel" dir="ltr" placeholder="5X XXX XXXX" />
      </div>
      {errs.phone && <div className="err">{errs.phone}</div>}
      <div className="grid2">
        <div>{Fld({ k: 'project_name', label: c.project })}</div>
        <div>{Fld({ k: 'project_location', label: c.location, max: 200 })}</div>
        <div>
          <label htmlFor="c-city">{f.city}</label>
          <select id="c-city" name="city" value={v.city} onChange={set('city')}>
            {cities.map(([ar, e2]) => <option key={ar} value={ar}>{en ? e2 : ar}</option>)}<option value="other">{f.cityOther}</option>
          </select>
          {v.city === 'other' && <><input aria-label={f.cityOtherLabel} placeholder={f.cityOtherLabel} value={v.cityOther} onChange={set('cityOther')} maxLength={60} style={{ marginTop: 8 }} />{errs.cityOther && <div className="err">{errs.cityOther}</div>}</>}
        </div>
        <div>
          <label htmlFor="c-ptype">{c.projectType}</label>
          <select id="c-ptype" name="project_type" value={v.project_type} onChange={set('project_type')}>
            <option value="">{c.chooseType}</option>{PROJECT_TYPES.map(([k, ar, e2]) => <option key={k} value={k}>{en ? e2 : ar}</option>)}
          </select>{errs.project_type && <div className="err">{errs.project_type}</div>}
        </div>
      </div>
      <label htmlFor="c-scope">{c.scope}</label>
      <textarea id="c-scope" name="scope" value={v.scope} onChange={set('scope')} maxLength={2000} style={{ minHeight: 100 }} />
      {errs.scope && <div className="err">{errs.scope}</div>}
      <label htmlFor="c-coop">{c.coop}</label>
      <select id="c-coop" name="cooperation_type" value={v.cooperation_type} onChange={set('cooperation_type')}>
        <option value="">{c.chooseCoop}</option>{COOPERATION_TYPES.map(([k, ar, e2]) => <option key={k} value={k}>{en ? e2 : ar}</option>)}
      </select>
      {errs.cooperation_type && <div className="err">{errs.cooperation_type}</div>}
      <div className="grid3">
        <div>{Fld({ k: 'budget', label: c.budget, max: 100 })}</div>
        <div>{Fld({ k: 'start_date', label: c.start, type: 'date', dir: 'ltr' })}</div>
        <div>{Fld({ k: 'delivery_date', label: c.delivery, type: 'date', dir: 'ltr' })}</div>
      </div>
      <label htmlFor="c-desc">{c.desc}</label>
      <textarea id="c-desc" name="details" value={v.details} onChange={set('details')} maxLength={3000} />
      {errs.details && <div className="err">{errs.details}</div>}
      <label htmlFor="c-notes">{c.notes}</label>
      <textarea id="c-notes" name="notes" value={v.notes} onChange={set('notes')} maxLength={2000} style={{ minHeight: 80 }} />
      <label htmlFor="c-files">{c.files}</label>
      <input id="c-files" type="file" multiple accept=".pdf,.xlsx,.xls,.docx,.doc,.jpg,.jpeg,.png,.webp" onChange={(e) => { addFiles([...e.target.files]); e.target.value = ''; }} />
      <div className="hint">{c.hint}</div>
      {errs.files && <div className="err">{errs.files}</div>}
      {files.length > 0 && <ul className="files">{files.map((file, i) => <li key={i}><span>{file.name}</span><button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))}>{f.remove}</button></li>)}</ul>}
      {prize && <div className="prizechip"><span>{t.attached} <b dir="ltr">{prize.code}</b> ({en ? prize.en : prize.ar})</span><button type="button" onClick={clearPrize}>{t.removeCode}</button></div>}
      <label className="consent"><input type="checkbox" checked={v.consent} onChange={(e) => setV({ ...v, consent: e.target.checked })} /> <span>{t.ind2.consent} <Link href="/privacy" target="_blank">{t.ind2.privacy}</Link></span></label>
      {errs.consent && <div className="err">{errs.consent}</div>}
      <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={v.website} onChange={set('website')} />
      {state.s === 'err' && <div className="alert bad" role="alert">{state.msg}{state.code && <small dir="ltr" style={{ display: 'block', marginTop: 6, opacity: .8 }}>Code: {state.code}</small>}{state.debug && <small dir="ltr" style={{ display: 'block', marginTop: 6 }}>[dev] {state.debug}</small>}</div>}
      <button className="btn" type="submit" disabled={state.s === 'sending'} style={{ width: '100%', marginTop: 14 }}>{state.s === 'sending' ? f.sending : c.send}</button>
    </form>
  );
}
