export const runtime = 'edge';
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) { setErr('Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø£Ùˆ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± ØºÙŠØ± ØµØ­ÙŠØ­Ø©.'); return; }
    router.replace('/admin');
  };
  return (
    <form className="login card" onSubmit={submit}>
      <img src="/logo.png" alt="Ø§Ù„Ø±ÙŠØ§Ù†" style={{ height: 110, margin: '0 auto 10px' }} />
      <h2 style={{ textAlign: 'center' }}>ØªØ³Ø¬ÙŠÙ„ Ø¯Ø®ÙˆÙ„ Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©</h2>
      <label htmlFor="e">Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ</label>
      <input id="e" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required dir="ltr" />
      <label htmlFor="p">ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±</label>
      <input id="p" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required dir="ltr" />
      {err && <div className="msg bad">{err}</div>}
      <button className="btn" style={{ width: '100%', marginTop: 14 }} disabled={busy}>{busy ? 'Ø¬Ø§Ø±Ù Ø§Ù„Ø¯Ø®ÙˆÙ„â€¦' : 'Ø¯Ø®ÙˆÙ„'}</button>
    </form>
  );
}

