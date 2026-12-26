'use client';

import './admin.css';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase, hasSupabase } from '@/lib/supabase';
import { AdminCtx, canOpen } from '@/lib/adminCtx';

const nav = [['/admin', 'الرئيسية'], ['/admin/quotes', 'الطلبات وCRM'], ['/admin/projects/edit', 'إضافة عمل'], ['/admin/projects', 'معرض الأعمال'], ['/admin/partners', 'الشركاء والمشاريع'],
  ['/admin/services', 'الخدمات'], ['/admin/pages', 'الصفحات والنصوص'], ['/admin/files', 'الملفات'], ['/admin/media', 'الصور'], ['/admin/content', 'آراء/باقات/فيديو'],
  ['/admin/settings', 'إعدادات الشركة'], ['/admin/users', 'المستخدمون'], ['/admin/backup', 'النسخ الاحتياطي']];
const KEYS = ['user_id', 'id', 'uid', 'user', 'auth_id', 'email', 'user_email', 'mail'];
const ROLE_LABEL = { owner: 'مالك', editor: 'محرر', sales: 'مبيعات' };

export default function AdminLayout({ children }) {
  const path = usePathname(); const router = useRouter();
  const [state, setState] = useState('loading'); // loading | ok | denied | nosetup
  const [info, setInfo] = useState(null); const [me, setMe] = useState({ role: 'owner', email: '' });
  const isAuthPage = path === '/admin/login' || path === '/admin/reset';

  useEffect(() => {
    if (!hasSupabase) { setState('nosetup'); return; }
    let live = true;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!live) return;
      if (isAuthPage) { if (session && path === '/admin/login') router.replace('/admin'); else setState('ok'); return; }
      if (!session) { router.replace('/admin/login'); return; }
      setState('loading');
      // 1) التحقق من السيرفر بمفتاح service_role (لا يتأثر بقيود RLS ويقبل user_id أو id أو email) ويعيد الدور
      let res = null;
      try { const r = await fetch('/api/admin/check', { headers: { Authorization: `Bearer ${session.access_token}` }, cache: 'no-store' }); res = { status: r.status, body: await r.json().catch(() => ({})) }; } catch {}
      if (!live) return;
      if (res?.body?.ok) { setMe({ role: res.body.role || 'owner', email: res.body.email || session.user.email }); setState('ok'); return; }
      if (res?.body?.reason === 'invalid_session') { await supabase.auth.signOut(); router.replace('/admin/login'); return; }
      // 2) إن لم يكن السيرفر مهيأ (لا يوجد SUPABASE_SERVICE_ROLE_KEY) نفحص من المتصفح بنفس المرونة
      if (!res || res.body?.fallback) {
        const uid = session.user.id.toLowerCase(), email = (session.user.email || '').toLowerCase();
        const { data: rows, error } = await supabase.from('admins').select('*').limit(1000);
        const mine = !error ? (rows || []).filter((r) => KEYS.some((k) => r[k] != null && [uid, email].includes(String(r[k]).trim().toLowerCase()))) : [];
        if (mine.length) { setMe({ role: mine[0].role || 'owner', email: session.user.email }); setState('ok'); return; }
        setInfo({ reason: error ? 'admins_unreadable' : 'not_admin', detail: error?.message, uid: session.user.id, email: session.user.email, columns: rows?.[0] ? Object.keys(rows[0]) : [], noServerKey: true });
      } else setInfo(res.body);
      setState('denied');
    })();
    return () => { live = false; };
  }, [path]);

  const logout = async () => { await supabase.auth.signOut(); router.replace('/admin/login'); };
  if (state === 'nosetup') return <div dir="rtl" className="ad"><div className="login card">لم يتم ربط Supabase بعد. راجعي ملف README وأضيفي متغيرات البيئة.</div></div>;
  if (state === 'denied') return (
    <div dir="rtl" className="ad"><div className="login card" style={{ maxWidth: 560 }}>
      <div className="msg bad">هذا الحساب غير موجود في جدول المديرين (admins).</div>
      {info && <>
        <p>الحساب: <b dir="ltr">{info.email}</b><br />UID: <b dir="ltr" style={{ wordBreak: 'break-all' }}>{info.uid}</b></p>
        {info.reason === 'admins_unreadable' && <p>تعذّرت قراءة جدول admins: <small dir="ltr">{info.detail}</small></p>}
        {info.columns?.length > 0 && <p><small>أعمدة جدول admins: <span dir="ltr">{info.columns.join(', ')}</span></small></p>}
        {info.noServerKey && <p><small>تنبيه: SUPABASE_SERVICE_ROLE_KEY غير مضاف في بيئة الموقع، فتم الفحص من المتصفح فقط.</small></p>}
        <p>شغّلي في SQL Editor:</p>
        <pre dir="ltr" style={{ background: '#f3ecdc', padding: 10, overflow: 'auto', fontSize: 13 }}>{`insert into admins (user_id, role) values ('${info.uid}', 'owner') on conflict do nothing;`}</pre>
        <p><small>ثم شغّلي supabase/fix-all.sql إن لم تكوني قد شغّلتِه.</small></p>
      </>}
      <div className="acts"><button className="btn" onClick={() => location.reload()}>إعادة المحاولة</button><button className="btn light" onClick={logout}>تسجيل الخروج</button></div>
    </div></div>
  );
  if (state === 'loading') return <div dir="rtl" className="ad"><div className="login">جارٍ التحقق من الصلاحية…</div></div>;
  if (isAuthPage) return <div dir="rtl" className="ad">{children}</div>;
  const items = nav.filter(([h]) => canOpen(me.role, h));
  return (
    <AdminCtx.Provider value={me}>
      <div dir="rtl" className="ad">
        <header className="ad-top"><div className="in">
          <b>لوحة الريان</b>
          {items.map(([h, l]) => <Link key={h} href={h} className={path === h ? 'on' : ''}>{l}</Link>)}
          <a href="/" target="_blank">عرض الموقع</a>
          <span className="who" title={me.email}>{ROLE_LABEL[me.role] || me.role}</span>
          <button onClick={logout}>تسجيل الخروج</button>
        </div></header>
        <main className="ad-main">{canOpen(me.role, path) ? children : <div className="card"><div className="msg bad">ليس لديك صلاحية لهذه الصفحة (دورك: {ROLE_LABEL[me.role] || me.role}).</div></div>}</main>
      </div>
    </AdminCtx.Provider>
  );
}
