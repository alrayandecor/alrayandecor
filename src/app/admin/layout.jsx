'use client';

import './admin.css';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase, hasSupabase } from '@/lib/supabase';

const nav = [['/admin', 'الرئيسية'], ['/admin/projects/edit', 'إضافة مشروع جديد'], ['/admin/projects', 'إدارة المشاريع'], ['/admin/media', 'إدارة الصور'],
  ['/admin/services', 'إدارة الخدمات'], ['/admin/content', 'الآراء والباقات'], ['/admin/quotes', 'طلبات العملاء'], ['/admin/settings', 'إعدادات الشركة']];

export default function AdminLayout({ children }) {
  const path = usePathname(); const router = useRouter();
  const [state, setState] = useState('loading'); // loading | ok | denied | nosetup
  const isLogin = path === '/admin/login';

  useEffect(() => {
    if (!hasSupabase) { setState('nosetup'); return; }
    if (isLogin) { setState('ok'); return; }
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { router.replace('/admin/login'); return; }
      // التحقق الفعلي من الصلاحية يتم في قاعدة البيانات: الجدول admins لا يظهر صفًّا إلا للمدير نفسه.
      const { data } = await supabase.from('admins').select('user_id').eq('user_id', session.user.id).maybeSingle();
      if (!data) { await supabase.auth.signOut(); setState('denied'); return; }
      setState('ok');
    })();
  }, [path]);

  const logout = async () => { await supabase.auth.signOut(); router.replace('/admin/login'); };
  if (state === 'nosetup') return <div dir="rtl" className="ad"><div className="login card">لم يتم ربط Supabase بعد. راجعي ملف README وأضيفي متغيرات البيئة.</div></div>;
  if (state === 'denied') return <div dir="rtl" className="ad"><div className="login card"><div className="msg bad">هذا الحساب ليس لديه صلاحية الإدارة.</div><Link className="btn" href="/admin/login">العودة لتسجيل الدخول</Link></div></div>;
  if (state === 'loading') return <div dir="rtl" className="ad"><div className="login">جارٍ التحميل…</div></div>;
  if (isLogin) return <div dir="rtl" className="ad">{children}</div>;
  return (
    <div dir="rtl" className="ad">
      <header className="ad-top"><div className="in">
        <b>لوحة الريان</b>
        {nav.map(([h, l]) => <Link key={h} href={h} className={path === h ? 'on' : ''}>{l}</Link>)}
        <a href="/" target="_blank">عرض الموقع</a>
        <button onClick={logout}>تسجيل الخروج</button>
      </div></header>
      <main className="ad-main">{children}</main>
    </div>
  );
}
