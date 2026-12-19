-- مخطط قاعدة بيانات الريان. شغّليه كاملًا مرة واحدة في Supabase: SQL Editor > New query.
create extension if not exists pgcrypto;

-- ===== الإداريون =====
create table if not exists admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table admins enable row level security;
create policy "admin reads own row" on admins for select using (user_id = auth.uid());

create or replace function is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

-- ===== الخدمات السبع (ثابتة العدد والترتيب) =====
create table if not exists services (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  sort_order int not null,
  title_ar text not null, title_en text not null,
  short_ar text not null, short_en text not null,
  summary_ar text not null default '', summary_en text not null default '',
  items_ar text[] not null default '{}', items_en text[] not null default '{}',
  image_path text
);
alter table services enable row level security;
create policy "services public read" on services for select using (true);
create policy "services admin update" on services for update using (is_admin()) with check (is_admin());
-- لا توجد سياسة إضافة أو حذف: الخدمات الرئيسية لا تُحذف من لوحة التحكم.

create or replace function protect_services() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and (new.slug <> old.slug or new.sort_order <> old.sort_order) then
    raise exception 'لا يمكن تغيير رابط الخدمة أو ترتيبها من لوحة التحكم';
  end if;
  return new;
end $$;
drop trigger if exists trg_protect_services on services;
create trigger trg_protect_services before update on services for each row execute function protect_services();

-- ===== المشاريع وصورها =====
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references services(id) on delete restrict,
  title_ar text not null default '', title_en text not null default '',
  desc_ar text not null default '', desc_en text not null default '',
  status text not null default 'draft' check (status in ('draft','published','hidden')),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists projects_service_idx on projects(service_id, status);
alter table projects enable row level security;
create policy "projects public read published" on projects for select using (status = 'published' or is_admin());
create policy "projects admin insert" on projects for insert with check (is_admin());
create policy "projects admin update" on projects for update using (is_admin()) with check (is_admin());
create policy "projects admin delete" on projects for delete using (is_admin());

create table if not exists project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  path text not null,
  thumb_path text,
  alt_ar text not null default '', alt_en text not null default '',
  sort_order int not null default 0,
  is_cover boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists one_cover_per_project on project_images(project_id) where is_cover;
alter table project_images enable row level security;
create policy "images public read of published" on project_images for select using (
  is_admin() or exists (select 1 from projects p where p.id = project_id and p.status = 'published'));
create policy "images admin write" on project_images for all using (is_admin()) with check (is_admin());

-- ===== إعدادات الموقع القابلة للتعديل (صفّ واحد) =====
create table if not exists site_settings (
  id int primary key check (id = 1),
  hero_image_path text,
  about_image_path text,
  email text,
  social jsonb not null default '{}',
  texts jsonb not null default '{}'
);
insert into site_settings (id) values (1) on conflict do nothing;
alter table site_settings enable row level security;
create policy "settings public read" on site_settings for select using (true);
create policy "settings admin update" on site_settings for update using (is_admin()) with check (is_admin());

-- ===== طلبات عروض الأسعار (خاصة) =====
create table if not exists quotes (
  id uuid primary key default gen_random_uuid(),
  name text not null, phone text not null, city text not null,
  service_id uuid references services(id) on delete set null,
  details text not null,
  status text not null default 'new' check (status in ('new','contacted','in_progress','completed','archived')),
  internal_notes text not null default '',
  created_at timestamptz not null default now()
);
-- رقم الطلب الظاهر للعميل وفي رسالة واتساب (لقواعد بيانات منشأة سابقًا يضيفه هذا السطر أيضًا)
alter table quotes add column if not exists number bigint generated by default as identity (start with 1001);
alter table quotes enable row level security;
create policy "quotes admin all" on quotes for all using (is_admin()) with check (is_admin());
-- لا توجد سياسة قراءة أو كتابة عامة. الإدراج يتم من الخادم فقط بمفتاح service_role.

create table if not exists quote_files (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references quotes(id) on delete cascade,
  path text not null, name text not null, size int not null, mime text not null
);
alter table quote_files enable row level security;
create policy "quote_files admin all" on quote_files for all using (is_admin()) with check (is_admin());

-- ===== سجل التعديلات المهمة =====
create table if not exists audit_log (
  id bigserial primary key,
  user_id uuid, action text, entity text, entity_id uuid,
  created_at timestamptz not null default now()
);
alter table audit_log enable row level security;
create policy "audit admin read" on audit_log for select using (is_admin());

create or replace function log_project_change() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into audit_log(user_id, action, entity, entity_id)
  values (auth.uid(), tg_op, 'project', coalesce(new.id, old.id));
  return coalesce(new, old);
end $$;
drop trigger if exists trg_audit_projects on projects;
create trigger trg_audit_projects after insert or update or delete on projects for each row execute function log_project_change();

create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists trg_touch_projects on projects;
create trigger trg_touch_projects before update on projects for each row execute function touch_updated_at();

-- ===== التخزين =====
insert into storage.buckets (id, name, public) values ('media', 'media', true) on conflict do nothing;
insert into storage.buckets (id, name, public) values ('quote-files', 'quote-files', false) on conflict do nothing;

create policy "media admin insert" on storage.objects for insert with check (bucket_id = 'media' and is_admin());
create policy "media admin update" on storage.objects for update using (bucket_id = 'media' and is_admin());
create policy "media admin delete" on storage.objects for delete using (bucket_id = 'media' and is_admin());
create policy "quote files admin read" on storage.objects for select using (bucket_id = 'quote-files' and is_admin());
create policy "quote files admin delete" on storage.objects for delete using (bucket_id = 'quote-files' and is_admin());
-- bucket الوسائط عام للقراءة (روابط ثابتة)، أما quote-files فخاص ولا يُقرأ إلا بواسطة الإدارة.

-- ===== تحديث 002: الآراء وباقات الصيانة وحقل الخدمة الأخرى =====
alter table quotes add column if not exists service_other text not null default '';

create table if not exists testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  subtitle_ar text not null default '', subtitle_en text not null default '',
  text_ar text not null default '', text_en text not null default '',
  status text not null default 'published' check (status in ('published','hidden')),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
alter table testimonials enable row level security;
drop policy if exists "testimonials public read" on testimonials;
create policy "testimonials public read" on testimonials for select using (status = 'published' or is_admin());
drop policy if exists "testimonials admin write" on testimonials;
create policy "testimonials admin write" on testimonials for all using (is_admin()) with check (is_admin());

create table if not exists maintenance_plans (
  id uuid primary key default gen_random_uuid(),
  sort_order int not null default 0,
  name_ar text not null, name_en text not null default '',
  audience_ar text not null default '', audience_en text not null default '',
  features_ar text[] not null default '{}', features_en text[] not null default '{}',
  highlight boolean not null default false,
  published boolean not null default true
);
alter table maintenance_plans enable row level security;
drop policy if exists "plans public read" on maintenance_plans;
create policy "plans public read" on maintenance_plans for select using (published or is_admin());
drop policy if exists "plans admin write" on maintenance_plans;
create policy "plans admin write" on maintenance_plans for all using (is_admin()) with check (is_admin());

-- ===== تحديث 003: صلاحيات الإدارة المرنة + الفيديوهات =====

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
