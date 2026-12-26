'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [err, setErr] = useState(''); const [ok, setOk] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr(''); setOk('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) { setErr('البريد أو كلمة المرور غير صحيحة.'); return; }
    router.replace('/admin');
  };
  const forgot = async () => {
    setErr(''); setOk('');
    if (!email) { setErr('اكتبي بريدك أولًا ثم اضغطي «نسيت كلمة المرور».'); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/admin/reset` });
    if (error) setErr('تعذّر إرسال رابط الاستعادة: ' + error.message); else setOk('إن كان البريد مسجلًا فقد أُرسل إليه رابط لاستعادة كلمة المرور.');
  };
  return (
    <form className="login card" onSubmit={submit}>
      <img src="/logo.png" alt="الريان" style={{ height: 110, margin: '0 auto 10px' }} />
      <h2 style={{ textAlign: 'center' }}>تسجيل دخول الإدارة</h2>
      <label htmlFor="e">البريد الإلكتروني</label>
      <input id="e" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required dir="ltr" />
      <label htmlFor="p">كلمة المرور</label>
      <input id="p" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required dir="ltr" />
      {err && <div className="msg bad">{err}</div>}{ok && <div className="msg ok">{ok}</div>}
      <button className="btn" style={{ width: '100%', marginTop: 14 }} disabled={busy}>{busy ? 'جارٍ الدخول…' : 'دخول'}</button>
      <p style={{ textAlign: 'center', marginTop: 12 }}><button type="button" onClick={forgot} style={{ background: 'none', border: 0, color: '#8F6A1F', textDecoration: 'underline', cursor: 'pointer', font: 'inherit' }}>نسيت كلمة المرور؟</button></p>
    </form>
  );
}
