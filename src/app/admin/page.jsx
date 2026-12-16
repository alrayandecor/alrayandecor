'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
export default function Dashboard() {
  const [s, setS] = useState(null);
  useEffect(() => { (async () => {
    const c = async (q) => (await q).count ?? 0;
    const head = { count: 'exact', head: true };
    setS({
      pub: await c(supabase.from('projects').select('id', head).eq('status', 'published')),
      draft: await c(supabase.from('projects').select('id', head).eq('status', 'draft')),
      hidden: await c(supabase.from('projects').select('id', head).eq('status', 'hidden')),
      qnew: await c(supabase.from('quotes').select('id', head).eq('status', 'new')),
      qall: await c(supabase.from('quotes').select('id', head))
    });
  })(); }, []);
  return (
    <>
      <h2>ملخص</h2>
      <div className="stats">
        {[['منشورة', s?.pub], ['مسودات', s?.draft], ['مخفية', s?.hidden], ['طلبات جديدة', s?.qnew], ['كل الطلبات', s?.qall]].map(([l, n]) => (
          <div className="card" key={l}><b>{n ?? '…'}</b>{l}</div>))}
      </div>
      <div className="acts">
        <Link className="btn" href="/admin/projects/edit">إضافة مشروع جديد</Link>
        <Link className="btn light" href="/admin/projects">إدارة المشاريع</Link>
        <Link className="btn light" href="/admin/media">إدارة الصور</Link>
        <Link className="btn light" href="/admin/services">إدارة الخدمات</Link>
        <Link className="btn light" href="/admin/quotes">طلبات العملاء</Link>
        <Link className="btn light" href="/admin/settings">إعدادات الشركة</Link>
      </div>
    </>
  );
}
