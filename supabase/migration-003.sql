-- ترقية 003: إصلاح صلاحيات الإدارة + فيديوهات. شغّليه مرة واحدة في SQL Editor.

-- 1) دالة صلاحية مرنة: تقبل المدير إن طابق user_id أو id أو uid أو email في جدول admins، مهما كانت أعمدته.
create or replace function is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from admins a
    where to_jsonb(a)->>'user_id' = auth.uid()::text
       or to_jsonb(a)->>'id'      = auth.uid()::text
       or to_jsonb(a)->>'uid'     = auth.uid()::text
       or lower(coalesce(to_jsonb(a)->>'email', '')) = lower(coalesce(auth.jwt()->>'email', '__none__'))
  );
$$;

-- 2) أمان: لا تتركي جدول admins بدون RLS! بدونها يستطيع أي زائر (بالمفتاح العام) إضافة نفسه مديرًا.
--    التحقق يتم من السيرفر بمفتاح service_role، ودالة is_admin() تعمل بصلاحية security definer، فلا حاجة لتعطيل RLS.
alter table admins enable row level security;
revoke insert, update, delete on admins from anon, authenticated;

-- 3) معرض الفيديوهات
create table if not exists videos (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  platform text not null check (platform in ('youtube','instagram','tiktok')),
  external_id text not null,
  title_ar text not null default '', title_en text not null default '',
  status text not null default 'published' check (status in ('published','hidden')),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
alter table videos enable row level security;
drop policy if exists "videos public read" on videos;
create policy "videos public read" on videos for select using (status = 'published' or is_admin());
drop policy if exists "videos admin write" on videos;
create policy "videos admin write" on videos for all using (is_admin()) with check (is_admin());
