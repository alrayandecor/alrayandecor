export const runtime = 'edge';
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
      <h2>Ù…Ù„Ø®Øµ</h2>
      <div className="stats">
        {[['Ù…Ù†Ø´ÙˆØ±Ø©', s?.pub], ['Ù…Ø³ÙˆØ¯Ø§Øª', s?.draft], ['Ù…Ø®ÙÙŠØ©', s?.hidden], ['Ø·Ù„Ø¨Ø§Øª Ø¬Ø¯ÙŠØ¯Ø©', s?.qnew], ['ÙƒÙ„ Ø§Ù„Ø·Ù„Ø¨Ø§Øª', s?.qall]].map(([l, n]) => (
          <div className="card" key={l}><b>{n ?? 'â€¦'}</b>{l}</div>))}
      </div>
      <div className="acts">
        <Link className="btn" href="/admin/projects/edit">Ø¥Ø¶Ø§ÙØ© Ù…Ø´Ø±ÙˆØ¹ Ø¬Ø¯ÙŠØ¯</Link>
        <Link className="btn light" href="/admin/projects">Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…Ø´Ø§Ø±ÙŠØ¹</Link>
        <Link className="btn light" href="/admin/media">Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„ØµÙˆØ±</Link>
        <Link className="btn light" href="/admin/services">Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ø®Ø¯Ù…Ø§Øª</Link>
        <Link className="btn light" href="/admin/quotes">Ø·Ù„Ø¨Ø§Øª Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡</Link>
        <Link className="btn light" href="/admin/settings">Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ø´Ø±ÙƒØ©</Link>
      </div>
    </>
  );
}

