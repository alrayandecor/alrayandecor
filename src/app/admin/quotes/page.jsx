'use client';

import { useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { AdminCtx } from '@/lib/adminCtx';
import { PROJECT_TYPES, COOPERATION_TYPES, PREFERRED_CONTACT, lab } from '@/config/taxonomy';

const DEFAULT_ST = [['new', 'طلب جديد'], ['reviewed', 'تمت مراجعة الطلب'], ['contacted', 'تم التواصل'], ['awaiting_info', 'بانتظار بيانات إضافية'], ['quote_preparing', 'عرض سعر قيد الإعداد'],
  ['quote_sent', 'تم إرسال العرض'], ['negotiating', 'قيد التفاوض'], ['contracted', 'تم التعاقد'], ['not_suitable', 'غير مناسب حاليًا'], ['closed', 'مغلق']];
const DONE = ['contracted', 'not_suitable', 'closed'];
const KINDS = [['call', 'اتصال'], ['whatsapp', 'واتساب'], ['email', 'بريد'], ['meeting', 'اجتماع'], ['note', 'ملاحظة']];
const today = () => new Date().toISOString().slice(0, 10);

export default function CRM() {
  const me = useContext(AdminCtx);
  const [rows, setRows] = useState([]); const [statuses, setStatuses] = useState(DEFAULT_ST.map(([key, label_ar], i) => ({ key, label_ar, sort_order: i, active: true })));
  const [f, setF] = useState({ q: '', type: '', status: '', from: '', to: '', due: false });
  const [open, setOpen] = useState(null); const [links, setLinks] = useState({}); const [fus, setFus] = useState({}); const [msg, setMsg] = useState(null);
  const [fu, setFu] = useState({ kind: 'call', note: '', next: '' }); const [showSt, setShowSt] = useState(false);

  const load = async () => {
    const q = await supabase.from('quotes').select('*, services(title_ar), quote_files(*)').order('created_at', { ascending: false });
    if (q.error) setMsg({ bad: true, t: 'تعذّر تحميل الطلبات: ' + q.error.message }); else setRows(q.data || []);
    const s = await supabase.from('crm_statuses').select('*').order('sort_order');
    if (!s.error && s.data?.length) setStatuses(s.data);
  };
  useEffect(() => { load(); }, []);
  const stLabel = (k) => statuses.find((s) => s.key === k)?.label_ar || k;
  const ok = (e, t) => setMsg(e ? { bad: true, t: 'فشل: ' + e.message } : { t });

  const shown = useMemo(() => rows.filter((r) => {
    if (f.type && (r.type || 'individual') !== f.type) return false;
    if (f.status && r.status !== f.status) return false;
    if (f.from && r.created_at.slice(0, 10) < f.from) return false;
    if (f.to && r.created_at.slice(0, 10) > f.to) return false;
    if (f.due && !(r.next_follow_up && r.next_follow_up <= today() && !DONE.includes(r.status))) return false;
    if (f.q) { const h = [r.number, r.name, r.phone, r.company_name, r.contact_person, r.project_name, r.city, r.email, r.details, r.id].join(' ').toLowerCase(); if (!h.includes(f.q.toLowerCase().replace('#', ''))) return false; }
    return true;
  }), [rows, f]);

  const upd = async (r, patch) => {
    const { error } = await supabase.from('quotes').update(patch).eq('id', r.id);
    ok(error, 'تم الحفظ.'); if (!error) setRows((x) => x.map((y) => (y.id === r.id ? { ...y, ...patch } : y)));
  };
  const show = async (r) => {
    if (open === r.id) { setOpen(null); return; }
    setOpen(r.id); setFu({ kind: 'call', note: '', next: '' });
    const out = {};
    for (const fl of r.quote_files || []) { const { data } = await supabase.storage.from('quote-files').createSignedUrl(fl.path, 600); if (data) out[fl.id] = data.signedUrl; }
    setLinks((l) => ({ ...l, ...out }));
    const { data } = await supabase.from('quote_followups').select('*').eq('quote_id', r.id).order('created_at', { ascending: false });
    setFus((x) => ({ ...x, [r.id]: data || [] }));
  };
  useEffect(() => { const id = new URLSearchParams(window.location.search).get('open'); const r = id && rows.find((x) => x.id === id); if (r && open !== id) show(r); }, [rows]);

  const addFollowup = async (r) => {
    if (!fu.note.trim()) return setMsg({ bad: true, t: 'اكتبي ملاحظة المتابعة.' });
    const { error } = await supabase.from('quote_followups').insert({ quote_id: r.id, kind: fu.kind, note: fu.note.trim(), next_follow_up: fu.next || null, created_by_email: me.email });
    if (error) return ok(error);
    const patch = { last_contact_at: new Date().toISOString(), next_follow_up: fu.next || null };
    if (r.status === 'new' || r.status === 'reviewed') patch.status = 'contacted';
    await upd(r, patch);
    const { data } = await supabase.from('quote_followups').select('*').eq('quote_id', r.id).order('created_at', { ascending: false });
    setFus((x) => ({ ...x, [r.id]: data || [] })); setFu({ kind: 'call', note: '', next: '' });
  };
  const del = async (r) => {
    if (!confirm('حذف الطلب نهائيًا مع مرفقاته؟ لا يمكن التراجع.')) return;
    const paths = (r.quote_files || []).map((x) => x.path); if (paths.length) await supabase.storage.from('quote-files').remove(paths);
    const { error } = await supabase.from('quotes').delete().eq('id', r.id); ok(error, 'تم حذف الطلب.'); load();
  };
  const csv = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const head = ['رقم الطلب', 'التاريخ', 'النوع', 'الاسم', 'الشركة', 'المسمى', 'الهاتف', 'البريد', 'المشروع', 'موقع المشروع', 'المدينة', 'نوع المشروع', 'الخدمة/نطاق الأعمال', 'نوع التعاون', 'الميزانية', 'بدء التنفيذ', 'التسليم', 'الحالة', 'آخر تواصل', 'المتابعة القادمة', 'الملاحظات الداخلية', 'التفاصيل', 'عدد المرفقات'];
    const lines = shown.map((r) => [r.number ?? String(r.id).slice(0, 8), new Date(r.created_at).toLocaleString('ar-SA'), (r.type || 'individual') === 'company' ? 'شركة' : 'فرد', r.contact_person || r.name, r.company_name, r.job_title, r.phone, r.email, r.project_name,
      r.project_location, r.city, lab(PROJECT_TYPES, r.project_type, 'ar'), r.scope || r.services?.title_ar || (r.service_other ? `أخرى: ${r.service_other}` : ''), lab(COOPERATION_TYPES, r.cooperation_type, 'ar'), r.budget, r.start_date, r.delivery_date,
      stLabel(r.status), r.last_contact_at ? new Date(r.last_contact_at).toLocaleString('ar-SA') : '', r.next_follow_up, r.internal_notes, r.details, (r.quote_files || []).length].map(esc).join(','));
    const blob = new Blob(['\ufeff' + [head.map(esc).join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `alrayan-crm-${today()}.csv`; a.click();
  };
  const counts = useMemo(() => { const c = {}; rows.forEach((r) => { c[r.status] = (c[r.status] || 0) + 1; }); return c; }, [rows]);
  const dueN = rows.filter((r) => r.next_follow_up && r.next_follow_up <= today() && !DONE.includes(r.status)).length;

  return (
    <>
      <h2>الطلبات وإدارة العملاء (CRM)</h2>
      {msg && <div className={`msg ${msg.bad ? 'bad' : 'ok'}`}>{msg.t}</div>}
      <div className="card">
        <div className="row2">
          <input placeholder="بحث: رقم الطلب، الاسم، الجوال، الشركة، المشروع، المدينة" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
          <div className="row2">
            <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="">كل الأنواع (فرد/شركة)</option><option value="individual">أفراد</option><option value="company">شركات ومشاريع</option></select>
            <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}><option value="">كل الحالات</option>{statuses.map((s) => <option key={s.key} value={s.key}>{s.label_ar} ({counts[s.key] || 0})</option>)}</select>
          </div>
        </div>
        <div className="row2" style={{ marginTop: 10 }}>
          <div className="row2"><div><label>من تاريخ</label><input type="date" dir="ltr" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></div><div><label>إلى تاريخ</label><input type="date" dir="ltr" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></div></div>
          <label className="chk" style={{ alignSelf: 'end' }}><input type="checkbox" checked={f.due} onChange={(e) => setF({ ...f, due: e.target.checked })} /> متابعات مستحقة اليوم أو متأخرة ({dueN})</label>
        </div>
        <div className="acts"><button className="btn sm light" onClick={csv}>تصدير Excel/CSV ({shown.length})</button>
          {me.role === 'owner' && <button className="btn sm light" onClick={() => setShowSt(!showSt)}>تعديل حالات CRM</button>}</div>
      </div>
      {showSt && me.role === 'owner' && <StatusEditor statuses={statuses} reload={load} ok={ok} />}
      <div className="tbl">
        {shown.length === 0 && <div className="card">لا توجد طلبات مطابقة.</div>}
        {shown.map((r) => {
          const co = (r.type || 'individual') === 'company'; const due = r.next_follow_up && r.next_follow_up <= today() && !DONE.includes(r.status);
          return (
            <div className="card" key={r.id} style={{ margin: 0 }}>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center' }}>
                <div>
                  <b>#{r.number ?? String(r.id).slice(0, 8).toUpperCase()}</b> <span className="pillst">{co ? 'شركة/مشروع' : 'فرد'}</span> <b>{co ? r.company_name || r.name : r.name}</b>
                  {co && r.contact_person && <> · {r.contact_person}</>} · <span dir="ltr">{r.phone}</span><br />
                  <small>{co ? r.project_name : (r.services?.title_ar || (r.service_other ? `أخرى: ${r.service_other}` : ''))} · {r.city} · {new Date(r.created_at).toLocaleString('ar-SA')}
                    {r.next_follow_up && <> · <span className={due ? 'due' : ''}>متابعة: {r.next_follow_up}{due ? ' (مستحقة)' : ''}</span></>}</small>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <select style={{ width: 210 }} value={r.status} onChange={(e) => upd(r, { status: e.target.value })}>{statuses.map((s) => <option key={s.key} value={s.key}>{s.label_ar}{s.active === false ? ' (معطّلة)' : ''}</option>)}</select>
                  <button className="btn sm light" onClick={() => show(r)}>{open === r.id ? 'إغلاق' : 'التفاصيل'}</button>
                </div>
              </div>
              {open === r.id && (
                <div style={{ marginTop: 14 }}>
                  <dl className="kv">
                    {co && <><dt>الشركة</dt><dd>{r.company_name}</dd><dt>مسؤول التواصل</dt><dd>{r.contact_person}{r.job_title ? ` (${r.job_title})` : ''}</dd><dt>البريد</dt><dd dir="ltr">{r.email}</dd>
                      <dt>المشروع</dt><dd>{r.project_name}{r.project_location ? ` — ${r.project_location}` : ''}</dd><dt>نوع المشروع</dt><dd>{lab(PROJECT_TYPES, r.project_type, 'ar')}</dd>
                      <dt>نوع التعاون</dt><dd>{lab(COOPERATION_TYPES, r.cooperation_type, 'ar')}</dd><dt>نطاق الأعمال</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{r.scope}</dd>
                      {r.budget && <><dt>الميزانية</dt><dd>{r.budget}</dd></>}{r.start_date && <><dt>بدء التنفيذ</dt><dd dir="ltr">{r.start_date}</dd></>}{r.delivery_date && <><dt>التسليم المطلوب</dt><dd dir="ltr">{r.delivery_date}</dd></>}</>}
                    {!co && r.preferred_contact && <><dt>وسيلة التواصل المفضلة</dt><dd>{lab(PREFERRED_CONTACT, r.preferred_contact, 'ar')}</dd></>}
                    {r.consent_at && <><dt>موافقة المعالجة</dt><dd dir="ltr">{new Date(r.consent_at).toLocaleString('ar-SA')}</dd></>}
                    {r.last_contact_at && <><dt>آخر تواصل</dt><dd>{new Date(r.last_contact_at).toLocaleString('ar-SA')}</dd></>}
                  </dl>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{r.details}</p>
                  <div className="acts">
                    <a className="btn sm" href={`tel:${r.phone}`}>اتصال</a>
                    <a className="btn sm light" target="_blank" rel="noopener" href={`https://wa.me/${String(r.phone).replace(/\D/g, '')}`}>واتساب</a>
                    {r.email && <a className="btn sm light" href={`mailto:${r.email}`}>بريد</a>}
                    {me.role === 'owner' && <button className="btn sm red" onClick={() => del(r)}>حذف الطلب</button>}
                  </div>
                  {(r.quote_files || []).length > 0 && <><b>المرفقات (روابط مؤقتة آمنة)</b><ul>{r.quote_files.map((fl) => (<li key={fl.id}>{links[fl.id] ? <a href={links[fl.id]} target="_blank" rel="noopener" style={{ textDecoration: 'underline' }}>{fl.name}</a> : fl.name} <small>({Math.round(fl.size / 1024)} ك.ب)</small></li>))}</ul></>}
                  <div className="row2">
                    <div><label>موعد المتابعة القادم</label><input type="date" dir="ltr" value={r.next_follow_up || ''} onChange={(e) => upd(r, { next_follow_up: e.target.value || null })} /></div>
                    <div><label>ملاحظات داخلية (لا تظهر للعميل)</label><textarea defaultValue={r.internal_notes} onBlur={(e) => e.target.value !== r.internal_notes && upd(r, { internal_notes: e.target.value })} style={{ minHeight: 70 }} /></div>
                  </div>
                  <h4 style={{ marginBottom: 6 }}>سجل المتابعات</h4>
                  <div className="card" style={{ background: '#faf6ec' }}>
                    <div className="row2"><div><label>نوع التواصل</label><select value={fu.kind} onChange={(e) => setFu({ ...fu, kind: e.target.value })}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
                      <div><label>المتابعة القادمة (اختياري)</label><input type="date" dir="ltr" value={fu.next} onChange={(e) => setFu({ ...fu, next: e.target.value })} /></div></div>
                    <label>ما تم في هذا التواصل</label><textarea value={fu.note} onChange={(e) => setFu({ ...fu, note: e.target.value })} style={{ minHeight: 70 }} />
                    <div className="acts"><button className="btn sm" onClick={() => addFollowup(r)}>تسجيل المتابعة</button></div>
                  </div>
                  {(fus[r.id] || []).map((x) => (<div className="fu" key={x.id}><b>{KINDS.find(([k]) => k === x.kind)?.[1] || x.kind}</b> · <small>{new Date(x.contacted_at || x.created_at).toLocaleString('ar-SA')} · {x.created_by_email}</small><br />{x.note}{x.next_follow_up && <><br /><small>متابعة قادمة: {x.next_follow_up}</small></>}</div>))}
                </div>)}
            </div>);
        })}
      </div>
    </>
  );
}

function StatusEditor({ statuses, reload, ok }) {
  const [list, setList] = useState(statuses); const [nw, setNw] = useState({ key: '', label_ar: '', label_en: '' });
  useEffect(() => setList(statuses), [statuses]);
  const save = async (s) => { const { error } = await supabase.from('crm_statuses').update({ label_ar: s.label_ar, label_en: s.label_en, active: s.active, sort_order: s.sort_order }).eq('key', s.key); ok(error, 'تم حفظ الحالة.'); if (!error) reload(); };
  const add = async () => {
    if (!/^[a-z0-9_]{2,30}$/.test(nw.key) || !nw.label_ar.trim()) return ok({ message: 'اكتبي مفتاحًا بالإنجليزية (حروف صغيرة وأرقام و_) واسمًا عربيًا.' });
    const { error } = await supabase.from('crm_statuses').insert({ key: nw.key, label_ar: nw.label_ar, label_en: nw.label_en || nw.label_ar, sort_order: list.length + 1 }); ok(error, 'تمت إضافة الحالة.'); if (!error) { setNw({ key: '', label_ar: '', label_en: '' }); reload(); }
  };
  return (
    <div className="card"><h3>حالات الطلبات</h3><p><small>تعديل الاسم/الترتيب/التعطيل. الحالات المعطّلة لا تختفي من الطلبات القديمة.</small></p>
      {list.map((s, i) => (
        <div className="row2" key={s.key} style={{ alignItems: 'end', marginBottom: 8 }}>
          <div className="row2"><input value={s.label_ar} onChange={(e) => setList(list.map((x) => (x.key === s.key ? { ...x, label_ar: e.target.value } : x)))} /><input dir="ltr" value={s.label_en || ''} onChange={(e) => setList(list.map((x) => (x.key === s.key ? { ...x, label_en: e.target.value } : x)))} /></div>
          <div className="acts" style={{ margin: 0 }}>
            <input type="number" style={{ width: 80 }} value={s.sort_order} onChange={(e) => setList(list.map((x) => (x.key === s.key ? { ...x, sort_order: Number(e.target.value) } : x)))} />
            <label className="chk"><input type="checkbox" checked={s.active !== false} onChange={(e) => setList(list.map((x) => (x.key === s.key ? { ...x, active: e.target.checked } : x)))} /> فعّالة</label>
            <button className="btn sm" onClick={() => save(list[i])}>حفظ</button><small dir="ltr">{s.key}</small>
          </div>
        </div>))}
      <h4>إضافة حالة</h4>
      <div className="row2"><input dir="ltr" placeholder="key مثل: site_visit" value={nw.key} onChange={(e) => setNw({ ...nw, key: e.target.value })} /><input placeholder="الاسم بالعربية" value={nw.label_ar} onChange={(e) => setNw({ ...nw, label_ar: e.target.value })} /></div>
      <div className="acts"><button className="btn sm" onClick={add}>إضافة</button></div>
    </div>
  );
}
