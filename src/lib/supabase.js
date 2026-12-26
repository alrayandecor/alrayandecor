import { createClient } from '@supabase/supabase-js';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const hasSupabase = Boolean(url && anon);
// عميل المتصفح/الخادم بالمفتاح العام: القراءة والكتابة محكومتان بسياسات RLS في قاعدة البيانات.
export const supabase = hasSupabase ? createClient(url, anon, { auth: { persistSession: true } }) : null;
export const publicUrl = (path) => (path && url ? `${url}/storage/v1/object/public/media/${path}` : null);
export const fileUrl = (bucket, path) => (path && url ? `${url}/storage/v1/object/public/${bucket}/${path}` : null);
