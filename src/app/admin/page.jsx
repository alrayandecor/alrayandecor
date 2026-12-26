'use client';
import { useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { AdminCtx } from '@/lib/adminCtx';

const day = (n) => new Date(Date.now() - n * 864e5).toISOString();
export default function Dashboard() {
  const me = useContext(AdminCtx); const [s, setS] = useState(null);
  useEffect(() => { (async () => {
    const head = { count: 'exact', head: true }; const c = async (q) => (await q).count ?? 0;
    const sales = me.role !== 'editor', edit = me.role !== 'sales'; const out = {};
    if (edit) Object.assign(out, { pub: await c(supabase.from('projects').select('id', head).eq('status', 'published')), draft: await c(supabase.from('projects').select('id', head).eq('status', 'draft')),
      partners: await c(supabase.from('partners').select('id', head)), cprojects: await c(supabase.from('contract_projects').select('id', head)) });
    if (sales) {
      Object.assign(out, { qnew: await c(supabase.from('quotes').select('id', head).eq('status', 'new')), qind: await c(supabase.from('quotes').select('id', head).eq('type', 'individual').gte('created_at', day(30))),
        qco: await c(supabase.from('quotes').select('id', head).eq('type', 'company').gte('created_at', day(30))),
        due: await c(supabase.from('quotes').select('id', head).lte('next_follow_up', new Date().toISOString().slice(0, 10)).not('status', 'in', '(contracted,not_suitable,closed)')),
        wa7: await c(supabase.from('events').select('id', head).eq('type', 'whatsapp_click').gte('created_at', day(7))), wa30: await c(supabase.from('events').select('id', head).eq('type', 'whatsapp_click').gte('created_at', day(30))),
        call7: await c(supabase.from('events').select('id', head).eq('type', 'call_click').gte('created_at', day(7))), call30: await c(supabase.from('events').select('id', head).eq('type', 'call_click').gte('created_at', day(30))) });
      const { data } = await supabase.from('quotes').select('service_id, services(title_ar)').gte('created_at', day(90)); const m = {};
      (data || []).forEach((q) => { const k = q.services?.title_ar || 'أخرى/شركات'; m[k] = (m[k] || 0) + 1; }); out.top = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 5);
    }
    setS(out);
  })(); }, [me.role]);
  const Card = ({ n, l }) => <div className="card"><b>{s?.[n] ?? '…'}</b>{l}</div>;
  return (
    <>
      <h2>ملخص</h2>
      {me.role !== 'editor' && <><h3>الطلبات (آخر 30 يومًا)</h3><div className="stats"><Card n="qnew" l="طلبات جديدة" /><Card n="qind" l="طلبات أفراد" /><Card n="qco" l="طلبات شركات" /><Card n="due" l="متابعات مستحقة" /></div>
        <h3>التفاعل مع الموقع</h3><div className="stats"><Card n="wa7" l="ضغطات واتساب (7 أيام)" /><Card n="wa30" l="واتساب (30 يومًا)" /><Card n="call7" l="ضغطات اتصال (7 أيام)" /><Card n="call30" l="اتصال (30 يومًا)" /></div>
        {s?.top?.length > 0 && <div className="card"><b>الخدمات الأكثر طلبًا (90 يومًا):</b> {s.top.map(([k, n]) => `${k} (${n})`).join(' · ')}</div>}
        <p><small>عدد الزيارات والصفحات الأكثر زيارة ومصادر الزيارات: من Google Analytics بعد إضافة معرّفه في «إعدادات الشركة».</small></p></>}
      {me.role !== 'sales' && <><h3>المحتوى</h3><div className="stats"><Card n="pub" l="أعمال منشورة" /><Card n="draft" l="مسودات" /><Card n="partners" l="شركاء" /><Card n="cprojects" l="مشاريع متعاقد عليها" /></div></>}
      <div className="acts">{me.role !== 'sales' && <><Link className="btn" href="/admin/projects/edit">إضافة عمل جديد</Link><Link className="btn light" href="/admin/partners">الشركاء والمشاريع</Link><Link className="btn light" href="/admin/pages">الصفحات والنصوص</Link><Link className="btn light" href="/admin/files">الملفات</Link></>}
        {me.role !== 'editor' && <Link className="btn light" href="/admin/quotes">الطلبات وCRM</Link>}</div>
    </>
  );
}
