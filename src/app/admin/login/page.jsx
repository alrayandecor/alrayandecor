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
    if (error) { setErr('البريد أو كلمة المرور غير صحيحة.'); return; }
    router.replace('/admin');
  };
  return (
    <form className="login card" onSubmit={submit}>
      <img src="/logo.png" alt="الريان" style={{ height: 110, margin: '0 auto 10px' }} />
      <h2 style={{ textAlign: 'center' }}>تسجيل دخول الإدارة</h2>
      <label htmlFor="e">البريد الإلكتروني</label>
      <input id="e" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required dir="ltr" />
      <label htmlFor="p">كلمة المرور</label>
      <input id="p" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required dir="ltr" />
      {err && <div className="msg bad">{err}</div>}
      <button className="btn" style={{ width: '100%', marginTop: 14 }} disabled={busy}>{busy ? 'جارٍ الدخول…' : 'دخول'}</button>
    </form>
  );
}
