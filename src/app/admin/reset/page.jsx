'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
// صفحة استعادة كلمة المرور: يفتحها الرابط الذي يصل بالبريد (جلسة استعادة مؤقتة من Supabase).
export default function Reset() {
  const router = useRouter();
  const [ready, setReady] = useState(false); const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [msg, setMsg] = useState(null);
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY' || ev === 'SIGNED_IN') setReady(true); });
    supabase.auth.getSession().then(({ data }) => { if (data.session) setReady(true); });
    return () => sub.subscription.unsubscribe();
  }, []);
  const save = async (e) => {
    e.preventDefault();
    if (pw.length < 10) return setMsg({ bad: true, t: 'كلمة المرور يجب ألا تقل عن 10 أحرف.' });
    if (pw !== pw2) return setMsg({ bad: true, t: 'كلمتا المرور غير متطابقتين.' });
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) return setMsg({ bad: true, t: 'تعذّر التغيير: ' + error.message });
    setMsg({ t: 'تم تغيير كلمة المرور. جارٍ التحويل…' }); setTimeout(() => router.replace('/admin'), 1200);
  };
  return (
    <form className="login card" onSubmit={save}>
      <h2 style={{ textAlign: 'center' }}>كلمة مرور جديدة</h2>
      {!ready && <div className="msg bad">افتحي هذه الصفحة من الرابط الذي وصلك بالبريد.</div>}
      <label>كلمة المرور الجديدة</label><input type="password" autoComplete="new-password" dir="ltr" value={pw} onChange={(e) => setPw(e.target.value)} />
      <label>تأكيد كلمة المرور</label><input type="password" autoComplete="new-password" dir="ltr" value={pw2} onChange={(e) => setPw2(e.target.value)} />
      {msg && <div className={`msg ${msg.bad ? 'bad' : 'ok'}`}>{msg.t}</div>}
      <button className="btn" style={{ width: '100%', marginTop: 14 }} disabled={!ready}>حفظ</button>
    </form>
  );
}
