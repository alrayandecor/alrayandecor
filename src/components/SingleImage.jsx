'use client';
import { useState } from 'react';
import { supabase, publicUrl } from '@/lib/supabase';
import { validateImage, processImage } from '@/lib/imageTools';
// رفع صورة واحدة (واجهة، من نحن، صورة خدمة). يُرجع المسار الجديد عبر onChange، ويحذف القديمة بعد نجاح الرفع.
export default function SingleImage({ path, onChange, folder,
  emptyText = 'لا توجد صورة (تظهر صورة توضيحية).', confirmText = 'إزالة هذه الصورة؟ سيعود المكان إلى الصورة التوضيحية.' }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const pick = async (e) => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    const bad = validateImage(file); if (bad) { setErr(bad); return; }
    setBusy(true); setErr('');
    try {
      const { full } = await processImage(file);
      const np = `${folder}/${crypto.randomUUID()}.webp`;
      const up = await supabase.storage.from('media').upload(np, full, { contentType: 'image/webp' });
      if (up.error) throw up.error;
      const old = path; await onChange(np);
      if (old) await supabase.storage.from('media').remove([old]);
    } catch (x) { setErr('فشل رفع الصورة: ' + (x.message || '')); }
    setBusy(false);
  };
  const remove = async () => {
    if (!confirm(confirmText)) return;
    setBusy(true); setErr('');
    try {
      const old = path; await onChange(null);
      if (old) { const del = await supabase.storage.from('media').remove([old]); if (del.error) throw del.error; }
    } catch (x) { setErr('فشل حذف الصورة: ' + (x.message || '')); }
    setBusy(false);
  };
  return (
    <div>
      {path ? <img src={publicUrl(path)} alt="" style={{ maxWidth: 320, width: '100%', borderRadius: 4, marginBottom: 8 }} /> : <p><small>{emptyText}</small></p>}
      <div className="acts" style={{ margin: 0 }}>
        <label className="btn sm light" style={{ margin: 0, cursor: 'pointer' }}>{busy ? 'جارٍ الرفع…' : path ? 'استبدال الصورة' : 'رفع صورة'}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} hidden disabled={busy} /></label>
        {path && <button type="button" className="btn sm red" onClick={remove} disabled={busy}>حذف الصورة</button>}
      </div>
      {err && <div className="msg bad">{err}</div>}
    </div>
  );
}
