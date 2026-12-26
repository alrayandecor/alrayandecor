'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { ROLES, lab } from '@/config/taxonomy';

async function api(method, body) {
  const { data: { session } } = await supabase.auth.getSession();
  const r = await fetch('/api/admin/users', { method, headers: { Authorization: `Bearer ${session?.access_token}`, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
}
// إدارة المستخدمين والصلاحيات (للمالك فقط). التحقق يتم على الخادم.
export default function Users() {
  const [users, setUsers] = useState([]); const [me, setMe] = useState(''); const [msg, setMsg] = useState(null); const [nw, setNw] = useState({ email: '', password: '', role: 'editor' });
  const load = async () => { const r = await api('GET'); if (r.body.ok) { setUsers(r.body.users); setMe(r.body.me); } else setMsg({ bad: true, t: r.body.error || `تعذّر التحميل (${r.body.reason || r.status}). تأكدي من إضافة SUPABASE_SERVICE_ROLE_KEY.` }); };
  useEffect(() => { load(); }, []);
  const res = (r, t) => { setMsg(r.body.ok ? { t } : { bad: true, t: r.body.error || r.body.reason || 'فشل' }); if (r.body.ok) load(); };
  const add = async () => { const r = await api('POST', nw); res(r, 'تم إنشاء المستخدم. أعطيه كلمة المرور بطريقة آمنة، ويمكنه تغييرها من «نسيت كلمة المرور».'); if (r.body.ok) setNw({ email: '', password: '', role: 'editor' }); };
  return (
    <>
      <h2>المستخدمون والصلاحيات</h2>
      <div className="card"><b>الأدوار:</b><ul style={{ margin: '6px 0' }}>
        <li><b>مالك:</b> كل الصلاحيات بما فيها المستخدمون والنسخ الاحتياطي وحالات CRM.</li>
        <li><b>محرر محتوى:</b> الصفحات والخدمات والمعرض والشركاء والملفات. لا يرى الطلبات.</li>
        <li><b>مبيعات:</b> الطلبات وCRM فقط. لا يعدّل المحتوى.</li></ul></div>
      {msg && <div className={`msg ${msg.bad ? 'bad' : 'ok'}`}>{msg.t}</div>}
      <div className="card"><h3>إضافة مستخدم</h3>
        <div className="row2"><div><label>البريد الإلكتروني</label><input dir="ltr" type="email" value={nw.email} onChange={(e) => setNw({ ...nw, email: e.target.value })} /></div>
          <div><label>كلمة مرور مؤقتة (10 أحرف فأكثر)</label><input dir="ltr" type="text" autoComplete="off" value={nw.password} onChange={(e) => setNw({ ...nw, password: e.target.value })} /></div></div>
        <label>الدور</label><select value={nw.role} onChange={(e) => setNw({ ...nw, role: e.target.value })}>{ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <div className="acts"><button className="btn" onClick={add}>إنشاء المستخدم</button></div></div>
      {users.map((u) => (
        <div className="item" key={u.user_id}><div className="grow"><b dir="ltr">{u.email || u.user_id}</b>{u.user_id === me && <small> (أنتِ)</small>}</div>
          <select style={{ width: 200 }} value={u.role} onChange={async (e) => res(await api('PATCH', { user_id: u.user_id, role: e.target.value }), 'تم تغيير الدور.')}>{ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          {u.user_id !== me && <button className="btn sm red" onClick={async () => { if (confirm('إزالة صلاحية الإدارة عن هذا المستخدم؟ (حسابه يبقى لكنه لا يدخل اللوحة)')) res(await api('DELETE', { user_id: u.user_id }), 'تمت إزالة الصلاحية.'); }}>إزالة الصلاحية</button>}</div>))}
    </>
  );
}
