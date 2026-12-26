-- =====================================================================================
-- الريان للأثاث والديكور: ملف الإصلاح الشامل (fix-all.sql)
-- شغّليه كاملًا مرة واحدة في Supabase > SQL Editor > New query > Run. آمن لإعادة التشغيل أكثر من مرة.
-- ما يفعله: ينشئ/يكمّل الجداول والأعمدة، يضبط الصلاحيات (GRANT) وسياسات الأمان (RLS)، يجهّز التخزين،
-- ويضيف الخدمات الثمانية + «خدمة أخرى» + باقات الصيانة. لا يحذف أي بيانات (مشاريع/صور/طلبات).
-- =====================================================================================

-- ---------- 1) جدول المديرين + دالة الصلاحية المرنة ----------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- تقبل المدير إن طابق أي عمود معروف (user_id / id / uid / email) في جدول admins مهما كان شكله.
create or replace function public.is_admin() returns boolean
language sql security definer stable set search_path = public as $fn$
  select exists (
    select 1 from public.admins a
    where to_jsonb(a)->>'user_id' = auth.uid()::text
       or to_jsonb(a)->>'id'      = auth.uid()::text
       or to_jsonb(a)->>'uid'     = auth.uid()::text
       or lower(coalesce(to_jsonb(a)->>'email', '')) = lower(coalesce(auth.jwt()->>'email', '__none__'))
  );
$fn$;

-- ---------- 1.5) الأدوار: owner (مالك: كل شيء) / editor (محتوى) / sales (طلبات وCRM) ----------
alter table public.admins add column if not exists role text not null default 'owner';
alter table public.admins add column if not exists email text;

create or replace function public.admin_role() returns text
language sql security definer stable set search_path = public as $fn$
  select coalesce(nullif(to_jsonb(a)->>'role', ''), 'owner') from public.admins a
  where to_jsonb(a)->>'user_id' = auth.uid()::text
     or to_jsonb(a)->>'id'      = auth.uid()::text
     or to_jsonb(a)->>'uid'     = auth.uid()::text
     or lower(coalesce(to_jsonb(a)->>'email', '')) = lower(coalesce(auth.jwt()->>'email', '__none__'))
  order by case coalesce(nullif(to_jsonb(a)->>'role', ''), 'owner') when 'owner' then 0 when 'editor' then 1 else 2 end
  limit 1;
$fn$;
create or replace function public.is_owner()  returns boolean language sql stable security definer set search_path = public as $fn$ select coalesce(public.admin_role() = 'owner', false) $fn$;
create or replace function public.can_edit()  returns boolean language sql stable security definer set search_path = public as $fn$ select coalesce(public.admin_role() in ('owner','editor'), false) $fn$;
create or replace function public.can_sales() returns boolean language sql stable security definer set search_path = public as $fn$ select coalesce(public.admin_role() in ('owner','sales'), false) $fn$;

-- ---------- 2) الجداول (تُنشأ إن لم توجد، وتُضاف الأعمدة الناقصة إن وجدت) ----------
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  sort_order int not null default 0,
  title_ar text not null default '', title_en text not null default '',
  short_ar text not null default '', short_en text not null default '',
  summary_ar text not null default '', summary_en text not null default '',
  items_ar text[] not null default '{}', items_en text[] not null default '{}',
  image_path text,
  is_other boolean not null default false
);
alter table public.services add column if not exists slug text;
alter table public.services add column if not exists sort_order int not null default 0;
alter table public.services add column if not exists title_ar text not null default '';
alter table public.services add column if not exists title_en text not null default '';
alter table public.services add column if not exists short_ar text not null default '';
alter table public.services add column if not exists short_en text not null default '';
alter table public.services add column if not exists summary_ar text not null default '';
alter table public.services add column if not exists summary_en text not null default '';
alter table public.services add column if not exists items_ar text[] not null default '{}';
alter table public.services add column if not exists items_en text[] not null default '{}';
alter table public.services add column if not exists image_path text;
alter table public.services add column if not exists is_other boolean not null default false;
-- دمج الصفوف المكررة لنفس الخدمة (إن وُجدت): نُبقي الصف الذي عليه مشاريع، وننقل المشاريع والطلبات إليه ثم نحذف المكرر.
do $$ declare r record; keep uuid; begin
  for r in select slug from public.services where slug is not null group by slug having count(*) > 1 loop
    select s.id into keep from public.services s where s.slug = r.slug
      order by (select count(*) from public.projects p where p.service_id = s.id) desc, s.ctid limit 1;
    update public.projects set service_id = keep where service_id in (select id from public.services where slug = r.slug and id <> keep);
    update public.quotes   set service_id = keep where service_id in (select id from public.services where slug = r.slug and id <> keep);
    delete from public.services where slug = r.slug and id <> keep;
  end loop;
end $$;
do $$ begin create unique index if not exists services_slug_uidx on public.services(slug);
exception when others then raise notice 'تخطي فهرس slug الفريد: %', sqlerrm; end $$;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  service_id uuid references public.services(id) on delete restrict,
  title_ar text not null default '', title_en text not null default '',
  desc_ar text not null default '', desc_en text not null default '',
  status text not null default 'draft',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.projects add column if not exists service_id uuid references public.services(id) on delete restrict;
alter table public.projects add column if not exists title_ar text not null default '';
alter table public.projects add column if not exists title_en text not null default '';
alter table public.projects add column if not exists desc_ar text not null default '';
alter table public.projects add column if not exists desc_en text not null default '';
alter table public.projects add column if not exists status text not null default 'draft';
alter table public.projects add column if not exists sort_order int not null default 0;
alter table public.projects add column if not exists created_at timestamptz not null default now();
alter table public.projects add column if not exists updated_at timestamptz not null default now();
create index if not exists projects_service_idx on public.projects(service_id, status);

create table if not exists public.project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  path text not null default '',
  thumb_path text,
  alt_ar text not null default '', alt_en text not null default '',
  sort_order int not null default 0,
  is_cover boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.project_images add column if not exists thumb_path text;
alter table public.project_images add column if not exists alt_ar text not null default '';
alter table public.project_images add column if not exists alt_en text not null default '';
alter table public.project_images add column if not exists sort_order int not null default 0;
alter table public.project_images add column if not exists is_cover boolean not null default false;
alter table public.project_images add column if not exists created_at timestamptz not null default now();
do $$ begin create unique index if not exists one_cover_per_project on public.project_images(project_id) where is_cover;
exception when others then raise notice 'تخطي فهرس الصورة الرئيسية: %', sqlerrm; end $$;

create table if not exists public.site_settings (
  id int primary key,
  hero_image_path text, about_image_path text, email text,
  social jsonb not null default '{}', texts jsonb not null default '{}'
);
alter table public.site_settings add column if not exists hero_image_path text;
alter table public.site_settings add column if not exists about_image_path text;
alter table public.site_settings add column if not exists email text;
alter table public.site_settings add column if not exists social jsonb not null default '{}';
alter table public.site_settings add column if not exists texts jsonb not null default '{}';
insert into public.site_settings (id) select 1 where not exists (select 1 from public.site_settings where id = 1);

create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  name text not null default '', phone text not null default '', city text not null default '',
  service_id uuid references public.services(id) on delete set null,
  service_other text not null default '',
  details text not null default '',
  status text not null default 'new',
  internal_notes text not null default '',
  created_at timestamptz not null default now()
);
alter table public.quotes add column if not exists service_id uuid references public.services(id) on delete set null;
alter table public.quotes add column if not exists service_other text not null default '';
alter table public.quotes add column if not exists details text not null default '';
alter table public.quotes add column if not exists status text not null default 'new';
alter table public.quotes add column if not exists internal_notes text not null default '';
alter table public.quotes add column if not exists created_at timestamptz not null default now();
alter table public.quotes add column if not exists number bigint generated by default as identity (start with 1001);

create table if not exists public.quote_files (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  path text not null default '', name text not null default '', size int not null default 0, mime text not null default ''
);

create table if not exists public.audit_log (
  id bigserial primary key, user_id uuid, action text, entity text, entity_id uuid, created_at timestamptz not null default now()
);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null default '',
  subtitle_ar text not null default '', subtitle_en text not null default '',
  text_ar text not null default '', text_en text not null default '',
  status text not null default 'published',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.maintenance_plans (
  id uuid primary key default gen_random_uuid(),
  sort_order int not null default 0,
  name_ar text not null default '', name_en text not null default '',
  audience_ar text not null default '', audience_en text not null default '',
  features_ar text[] not null default '{}', features_en text[] not null default '{}',
  highlight boolean not null default false,
  published boolean not null default true
);

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  url text not null default '', platform text not null default 'youtube', external_id text not null default '',
  title_ar text not null default '', title_en text not null default '',
  status text not null default 'published',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- 2.5) جداول وأعمدة الإصدار الموسّع (الشركات والمشاريع وCRM) ----------
alter table public.services add column if not exists visible boolean not null default true;

alter table public.projects add column if not exists category text not null default '';
alter table public.projects add column if not exists sector text not null default '';
alter table public.projects add column if not exists city text not null default '';
alter table public.projects add column if not exists scope_ar text not null default '';
alter table public.projects add column if not exists scope_en text not null default '';
alter table public.projects add column if not exists show_on_home boolean not null default false;
alter table public.projects add column if not exists video_url text not null default '';
alter table public.projects add column if not exists video_path text not null default '';
alter table public.project_images add column if not exists kind text not null default 'normal';

create table if not exists public.site_content (
  key text primary key, value_ar text not null default '', value_en text not null default '', updated_at timestamptz not null default now()
);
create table if not exists public.site_sections (
  key text primary key, visible boolean not null default true, sort_order int not null default 0
);

create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null default '', name_en text not null default '',
  logo_path text,
  description_ar text not null default '', description_en text not null default '',
  website text not null default '',
  visible boolean not null default true,
  publish_consent boolean not null default false,   -- لا يظهر شعار/اسم شركة قبل تأكيد موافقتها على النشر
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.contract_projects (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid references public.partners(id) on delete set null,
  name_ar text not null default '', name_en text not null default '',
  client_name text not null default '',
  city text not null default '',
  project_type text not null default 'residential',
  scope_ar text not null default '', scope_en text not null default '',
  description_ar text not null default '', description_en text not null default '',
  status text not null default 'contracted',
  start_date date,
  video_url text not null default '', video_path text not null default '',
  visible boolean not null default true,
  publish_consent boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.contract_project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.contract_projects(id) on delete cascade,
  path text not null default '', thumb_path text,
  alt_ar text not null default '', alt_en text not null default '',
  sort_order int not null default 0, created_at timestamptz not null default now()
);
create table if not exists public.company_files (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'profile',
  lang text not null default 'both',
  title_ar text not null default '', title_en text not null default '',
  description_ar text not null default '', description_en text not null default '',
  path text not null default '', size int not null default 0,
  visible boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.crm_statuses (
  key text primary key, label_ar text not null default '', label_en text not null default '',
  sort_order int not null default 0, active boolean not null default true
);
alter table public.quotes add column if not exists type text not null default 'individual';
alter table public.quotes add column if not exists company_name text not null default '';
alter table public.quotes add column if not exists contact_person text not null default '';
alter table public.quotes add column if not exists job_title text not null default '';
alter table public.quotes add column if not exists email text not null default '';
alter table public.quotes add column if not exists project_name text not null default '';
alter table public.quotes add column if not exists project_location text not null default '';
alter table public.quotes add column if not exists project_type text not null default '';
alter table public.quotes add column if not exists scope text not null default '';
alter table public.quotes add column if not exists cooperation_type text not null default '';
alter table public.quotes add column if not exists budget text not null default '';
alter table public.quotes add column if not exists start_date date;
alter table public.quotes add column if not exists delivery_date date;
alter table public.quotes add column if not exists preferred_contact text not null default '';
alter table public.quotes add column if not exists consent_at timestamptz;
alter table public.quotes add column if not exists next_follow_up date;
alter table public.quotes add column if not exists last_contact_at timestamptz;

create table if not exists public.quote_followups (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  kind text not null default 'note',
  note text not null default '',
  contacted_at timestamptz not null default now(),
  next_follow_up date,
  created_by uuid default auth.uid(),
  created_by_email text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists public.events (
  id bigserial primary key, type text not null, path text not null default '', lang text not null default '', created_at timestamptz not null default now()
);
create index if not exists events_type_idx on public.events(type, created_at);
create index if not exists quotes_type_status_idx on public.quotes(type, status, created_at);
create index if not exists followups_quote_idx on public.quote_followups(quote_id, created_at);

-- ---------- 3) المشغّلات (حماية الخدمات الأساسية، سجل التعديلات، وقت التحديث) ----------
create or replace function public.protect_services() returns trigger language plpgsql as $fn$
begin
  if auth.uid() is not null and new.slug <> old.slug then
    raise exception 'لا يمكن تغيير رابط (slug) الخدمة بعد إنشائها';
  end if;
  return new;
end $fn$;
drop trigger if exists trg_protect_services on public.services;
create trigger trg_protect_services before update on public.services for each row execute function public.protect_services();

create or replace function public.log_project_change() returns trigger language plpgsql security definer set search_path = public as $fn$
begin
  insert into public.audit_log(user_id, action, entity, entity_id) values (auth.uid(), tg_op, 'project', coalesce(new.id, old.id));
  return coalesce(new, old);
end $fn$;
drop trigger if exists trg_audit_projects on public.projects;
create trigger trg_audit_projects after insert or update or delete on public.projects for each row execute function public.log_project_change();

create or replace function public.touch_updated_at() returns trigger language plpgsql as $fn$
begin new.updated_at = now(); return new; end $fn$;
drop trigger if exists trg_touch_projects on public.projects;
create trigger trg_touch_projects before update on public.projects for each row execute function public.touch_updated_at();

-- ---------- 4) سياسات الأمان RLS (حسب الدور) ----------
-- نحذف أولًا كل السياسات القديمة على هذه الجداول (قد تكون سياسات «السماح للجميع» من محاولات سابقة) ثم نبني الصحيحة.
do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public'
    and tablename in ('admins','services','projects','project_images','site_settings','quotes','quote_files','audit_log','testimonials','maintenance_plans','videos',
                      'site_content','site_sections','partners','contract_projects','contract_project_images','company_files','crm_statuses','quote_followups','events')
  loop execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename); end loop;
end $$;

alter table public.admins                  enable row level security;
alter table public.services                enable row level security;
alter table public.projects                enable row level security;
alter table public.project_images          enable row level security;
alter table public.site_settings           enable row level security;
alter table public.quotes                  enable row level security;
alter table public.quote_files             enable row level security;
alter table public.audit_log               enable row level security;
alter table public.testimonials            enable row level security;
alter table public.maintenance_plans       enable row level security;
alter table public.videos                  enable row level security;
alter table public.site_content            enable row level security;
alter table public.site_sections           enable row level security;
alter table public.partners                enable row level security;
alter table public.contract_projects       enable row level security;
alter table public.contract_project_images enable row level security;
alter table public.company_files           enable row level security;
alter table public.crm_statuses            enable row level security;
alter table public.quote_followups         enable row level security;
alter table public.events                  enable row level security;

-- المديرون: يقرأ أي مدير. لا كتابة من المتصفح إطلاقًا (الإدارة من صفحة المستخدمين عبر الخادم أو من SQL Editor).
create policy admins_read on public.admins for select using (public.is_admin());

-- محتوى الموقع (يديره المالك والمحرر): الزائر يقرأ المنشور/الظاهر فقط.
create policy services_read   on public.services for select using (visible or public.can_edit());
create policy services_insert on public.services for insert with check (public.can_edit());
create policy services_update on public.services for update using (public.can_edit()) with check (public.can_edit());
create policy services_delete on public.services for delete using (public.can_edit());

create policy projects_read   on public.projects for select using (status = 'published' or public.is_admin());
create policy projects_insert on public.projects for insert with check (public.can_edit());
create policy projects_update on public.projects for update using (public.can_edit()) with check (public.can_edit());
create policy projects_delete on public.projects for delete using (public.can_edit());
create policy images_read  on public.project_images for select using (
  public.is_admin() or exists (select 1 from public.projects p where p.id = project_id and p.status = 'published'));
create policy images_write on public.project_images for all using (public.can_edit()) with check (public.can_edit());

create policy settings_read   on public.site_settings for select using (true);
create policy settings_insert on public.site_settings for insert with check (public.can_edit());
create policy settings_update on public.site_settings for update using (public.can_edit()) with check (public.can_edit());
create policy content_read  on public.site_content  for select using (true);
create policy content_write on public.site_content  for all using (public.can_edit()) with check (public.can_edit());
create policy sections_read  on public.site_sections for select using (true);
create policy sections_write on public.site_sections for all using (public.can_edit()) with check (public.can_edit());

create policy testimonials_read  on public.testimonials for select using (status = 'published' or public.is_admin());
create policy testimonials_admin on public.testimonials for all using (public.can_edit()) with check (public.can_edit());
create policy plans_read  on public.maintenance_plans for select using (published or public.is_admin());
create policy plans_admin on public.maintenance_plans for all using (public.can_edit()) with check (public.can_edit());
create policy videos_read  on public.videos for select using (status = 'published' or public.is_admin());
create policy videos_admin on public.videos for all using (public.can_edit()) with check (public.can_edit());

-- الشركاء والمشاريع المتعاقد عليها: لا تظهر للزائر إلا إذا كانت «ظاهرة» و«تمت الموافقة على النشر».
create policy partners_read  on public.partners for select using ((visible and publish_consent) or public.is_admin());
create policy partners_write on public.partners for all using (public.can_edit()) with check (public.can_edit());
create policy cprojects_read  on public.contract_projects for select using ((visible and publish_consent) or public.is_admin());
create policy cprojects_write on public.contract_projects for all using (public.can_edit()) with check (public.can_edit());
create policy cpimages_read  on public.contract_project_images for select using (
  public.is_admin() or exists (select 1 from public.contract_projects p where p.id = project_id and p.visible and p.publish_consent));
create policy cpimages_write on public.contract_project_images for all using (public.can_edit()) with check (public.can_edit());
create policy cfiles_read  on public.company_files for select using (visible or public.is_admin());
create policy cfiles_write on public.company_files for all using (public.can_edit()) with check (public.can_edit());

-- الطلبات وCRM (يديرها المالك وفريق المبيعات فقط). الزائر يرسل عبر /api/quote بمفتاح الخادم ولا يقرأ أحد غيرهم.
create policy quotes_admin      on public.quotes          for all using (public.can_sales()) with check (public.can_sales());
create policy quote_files_admin on public.quote_files     for all using (public.can_sales()) with check (public.can_sales());
create policy followups_admin   on public.quote_followups for all using (public.can_sales()) with check (public.can_sales());
create policy crm_status_read   on public.crm_statuses    for select using (public.is_admin());
create policy crm_status_write  on public.crm_statuses    for all using (public.is_owner()) with check (public.is_owner());
create policy events_read on public.events for select using (public.is_admin());
create policy audit_read  on public.audit_log for select using (public.is_owner());

-- ---------- 5) التخزين (Storage) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('media', 'media', true, 10485760, array['image/jpeg','image/png','image/webp']),
  ('company-files', 'company-files', true, 26214400, array['application/pdf','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/msword','image/jpeg','image/png','image/webp']),
  ('videos', 'videos', true, 52428800, array['video/mp4','video/webm']),
  ('quote-files', 'quote-files', false, 10485760, array['image/jpeg','image/png','image/webp','application/pdf','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/msword'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

do $$ declare r record; begin
  for r in select policyname from pg_policies where schemaname = 'storage' and tablename = 'objects'
    and (coalesce(qual,'') || ' ' || coalesce(with_check,'')) ~ '(media|quote-files|company-files|videos)'
  loop execute format('drop policy if exists %I on storage.objects', r.policyname); end loop;
end $$;
create policy rayan_media_read   on storage.objects for select using (bucket_id in ('media','company-files','videos'));
create policy rayan_media_insert on storage.objects for insert with check (bucket_id in ('media','company-files','videos') and public.can_edit());
create policy rayan_media_update on storage.objects for update using (bucket_id in ('media','company-files','videos') and public.can_edit());
create policy rayan_media_delete on storage.objects for delete using (bucket_id in ('media','company-files','videos') and public.can_edit());
create policy rayan_quotefiles_read   on storage.objects for select using (bucket_id = 'quote-files' and public.can_sales());
create policy rayan_quotefiles_delete on storage.objects for delete using (bucket_id = 'quote-files' and public.can_sales());
-- رفع مرفقات العملاء يتم من الخادم بمفتاح service_role (لا يحتاج سياسة)، ومجلد quote-files خاص بالكامل.

-- ---------- 6) الصلاحيات GRANT ----------
-- هذا ما يحل أخطاء permission denied for table ... : الأدوار تحتاج GRANT، والأمان الفعلي تضبطه سياسات RLS أعلاه.
grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables    in schema public to anon, authenticated, service_role;
grant all privileges on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all privileges on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all privileges on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions        to anon, authenticated, service_role;
-- تحصين إضافي: لا حاجة للزوار/المستخدمين لهذه الصلاحيات، ولجدول المديرين لا كتابة من المتصفح أبدًا.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
revoke insert, update, delete on public.admins from anon, authenticated;

-- ---------- 7) البيانات الأساسية: 8 خدمات + «خدمة أخرى» + باقات الصيانة (تُضاف الناقص فقط، ولا تُستبدل نصوصك) ----------
insert into public.services (slug, sort_order, title_ar, title_en, short_ar, short_en, summary_ar, summary_en, items_ar, items_en, is_other)
select v.* from (values
  ($$kitchens-dining$$, 1, $$المطابخ وغرف السفرة$$, $$Kitchens & Dining Rooms$$, $$المطابخ وغرف السفرة$$, $$Kitchens & Dining$$, $$تفصيل المطابخ وتصميم وحداتها، وطاولات السفرة ووحدات البوفيه والتخزين، بتصميمات تناسب المساحات المختلفة.$$, $$Custom kitchens and kitchen units, dining tables, buffet and storage units, in designs that suit different spaces.$$, ARRAY[$$تفصيل المطابخ$$,$$تصميم وحدات المطابخ$$,$$طاولات السفرة$$,$$وحدات البوفيه والتخزين$$,$$تصميمات تناسب المساحات المختلفة$$]::text[], ARRAY[$$Custom kitchens$$,$$Kitchen unit design$$,$$Dining tables$$,$$Buffet and storage units$$,$$Designs for different spaces$$]::text[], false),
  ($$dressing-bedrooms$$, 2, $$الدريسنج روم وغرف النوم$$, $$Dressing Rooms & Bedrooms$$, $$غرف النوم والدريسنج$$, $$Bedrooms & Dressing$$, $$غرف الملابس وخزائنها، والأسرة وخلفيات السرير والكومودينات ووحدات التخزين.$$, $$Dressing rooms and wardrobes, beds, headboards, chests of drawers and storage units.$$, ARRAY[$$غرف الملابس$$,$$خزائن الملابس$$,$$الأسرة$$,$$خلفيات السرير$$,$$الكومودينات$$,$$وحدات التخزين$$]::text[], ARRAY[$$Dressing rooms$$,$$Wardrobes$$,$$Beds$$,$$Headboards$$,$$Chests of drawers$$,$$Storage units$$]::text[], false),
  ($$wooden-doors$$, 3, $$الأبواب الخشبية$$, $$Wooden Doors$$, $$الأبواب الخشبية$$, $$Wooden Doors$$, $$تفصيل الأبواب وتركيبها، والتجليدات المحيطة بها، والتشطيبات والديكورات الخشبية.$$, $$Door making and installation, door surrounds, wood finishes and decorative woodwork.$$, ARRAY[$$تفصيل الأبواب$$,$$تركيب الأبواب$$,$$التجليدات المحيطة بالأبواب$$,$$التشطيبات والديكورات الخشبية$$]::text[], ARRAY[$$Custom doors$$,$$Door installation$$,$$Door surrounds and cladding$$,$$Wood finishes and decorative woodwork$$]::text[], false),
  ($$home-furniture$$, 4, $$الأثاث المنزلي والصالونات وغرف المعيشة$$, $$Home Furniture, Sofas & Living Rooms$$, $$الأثاث المنزلي$$, $$Home Furniture$$, $$الأثاث المنزلي وغرف المعيشة والصالونات والطاولات والقطع الخشبية المنزلية.$$, $$Home furniture, living rooms, sofa sets, tables and wooden household pieces.$$, ARRAY[$$الأثاث المنزلي$$,$$غرف المعيشة$$,$$الصالونات$$,$$الطاولات$$,$$القطع الخشبية المنزلية$$]::text[], ARRAY[$$Home furniture$$,$$Living rooms$$,$$Sofa sets$$,$$Tables$$,$$Wooden household pieces$$]::text[], false),
  ($$tv-units$$, 5, $$مكتبات الشاشة$$, $$TV Units$$, $$مكتبات الشاشة$$, $$TV Units$$, $$مكتبات التلفزيون ووحدات الشاشة والتخزين والأرفف، بدمج الخشب والإضاءة والديكور.$$, $$TV units, screen units, storage and shelving, combining wood, lighting and decor.$$, ARRAY[$$مكتبات التلفزيون$$,$$وحدات الشاشة$$,$$وحدات التخزين$$,$$الأرفف$$,$$دمج الخشب والإضاءة والديكور$$]::text[], ARRAY[$$TV units$$,$$Screen units$$,$$Storage units$$,$$Shelving$$,$$Combining wood, lighting and decor$$]::text[], false),
  ($$decor-wall-cladding$$, 6, $$الديكورات وتجليد الحوائط والإضاءات$$, $$Decor, Wall Cladding & Lighting$$, $$الديكورات وتجليد الحوائط$$, $$Decor & Wall Cladding$$, $$تجليد الحوائط والديكورات الخشبية والفواصل والرفوف، مع الإضاءة المخفية والمدمجة بالتصميمات الخشبية.$$, $$Wall cladding, wooden decor, partitions and shelves, with hidden and built-in lighting integrated into wood designs.$$, ARRAY[$$تجليد الحوائط$$,$$الديكورات الخشبية$$,$$الفواصل$$,$$الرفوف$$,$$الإضاءة المخفية$$,$$الإضاءة المدمجة بالتصميمات الخشبية$$]::text[], ARRAY[$$Wall cladding$$,$$Wooden decor$$,$$Partitions$$,$$Shelves$$,$$Hidden lighting$$,$$Lighting built into wood designs$$]::text[], false),
  ($$parquet-flooring-railings$$, 7, $$الباركيه والأرضيات والدرابزين$$, $$Parquet, Flooring & Railings$$, $$الباركيه والأرضيات والدرابزين$$, $$Parquet, Floors & Railings$$, $$تركيب الباركيه والأرضيات الخشبية والدرابزين والتشطيبات الخشبية.$$, $$Parquet installation, wooden flooring, railings and wood finishing.$$, ARRAY[$$تركيب الباركيه$$,$$الأرضيات الخشبية$$,$$الدرابزين$$,$$التشطيبات الخشبية$$]::text[], ARRAY[$$Parquet installation$$,$$Wooden flooring$$,$$Railings$$,$$Wood finishing$$]::text[], false),
  ($$interior-3d-design$$, 8, $$التصميم الداخلي وتصميم الأثاث ثلاثي الأبعاد (3D)$$, $$Interior Design & 3D Furniture Design$$, $$التصميم الداخلي 3D$$, $$Interior & 3D Design$$, $$تصميمات 3D واقعية ومخططات تنفيذية دقيقة للمطابخ وغرف النوم والدريسنج والمساحات الداخلية قبل التصنيع. اطلب التصميم فقط، أو التصميم مع التنفيذ.$$, $$Realistic 3D designs and precise execution drawings for kitchens, bedrooms, dressing rooms and interior spaces before manufacturing. Order the design only, or design with execution.$$, ARRAY[$$تصميمات ثلاثية الأبعاد (3D) واقعية$$,$$مخططات تنفيذية دقيقة قبل التصنيع$$,$$تصميم المطابخ وغرف النوم والدريسنج$$,$$تصميم المساحات الداخلية$$,$$طلب التصميم فقط$$,$$التصميم مع التنفيذ$$]::text[], ARRAY[$$Realistic 3D designs$$,$$Precise execution drawings before manufacturing$$,$$Kitchen, bedroom and dressing room design$$,$$Interior space design$$,$$Design only$$,$$Design with execution$$]::text[], false),
  ($$other$$, 9, $$خدمة أخرى$$, $$Other service$$, $$أخرى$$, $$Other$$, $$مشاريع وأعمال أخرى حسب طلبك.$$, $$Other projects and work made to your request.$$, ARRAY[]::text[], ARRAY[]::text[], true)
) as v(slug, sort_order, title_ar, title_en, short_ar, short_en, summary_ar, summary_en, items_ar, items_en, is_other)
where not exists (select 1 from public.services s where s.slug = v.slug);
update public.services set is_other = true where slug = 'other';

insert into public.maintenance_plans (sort_order, name_ar, name_en, audience_ar, audience_en, features_ar, features_en, highlight)
select * from (values
  (1, $$باقة الضمان الأساسي$$, $$Basic Warranty Plan$$, $$للمنازل$$, $$For homes$$, ARRAY[$$ضمان على جودة التنفيذ والتركيب وفق شروط العقد$$,$$معالجة عيوب التصنيع والتركيب$$,$$تواصل مباشر وسريع عبر واتساب$$,$$مدة التغطية وتفاصيلها تُحدَّد في العقد$$]::text[], ARRAY[$$Warranty on workmanship and installation per the contract terms$$,$$Fixing of manufacturing and installation defects$$,$$Direct, quick contact via WhatsApp$$,$$Coverage period and details are set in the contract$$]::text[], false),
  (2, $$باقة الصيانة السنوية الشاملة$$, $$Comprehensive Annual Maintenance Plan$$, $$للمنازل والفنادق والشركات$$, $$For homes, hotels and companies$$, ARRAY[$$زيارات صيانة دورية مجدولة على مدار السنة$$,$$فحص الأخشاب والمفصلات والأدراج والأبواب والتشطيبات$$,$$ضبط ومعالجة الأعطال الشائعة في المطابخ والأبواب والأثاث$$,$$أولوية في المتابعة لعملاء العقود$$,$$عدد الزيارات والأسعار تُحدَّد في العقد$$]::text[], ARRAY[$$Scheduled periodic maintenance visits throughout the year$$,$$Inspection of wood, hinges, drawers, doors and finishes$$,$$Adjustment and repair of common issues in kitchens, doors and furniture$$,$$Follow-up priority for contract clients$$,$$Number of visits and pricing are set in the contract$$]::text[], true)
) as v(sort_order, name_ar, name_en, audience_ar, audience_en, features_ar, features_en, highlight)
where not exists (select 1 from public.maintenance_plans);

-- حالات CRM العشر (تُضاف الناقصة فقط، ويمكن تعديل الأسماء من لوحة التحكم)
insert into public.crm_statuses (key, label_ar, label_en, sort_order)
select v.* from (values
  ('new', 'طلب جديد', 'New request', 1),
  ('reviewed', 'تمت مراجعة الطلب', 'Reviewed', 2),
  ('contacted', 'تم التواصل', 'Contacted', 3),
  ('awaiting_info', 'بانتظار بيانات إضافية', 'Awaiting information', 4),
  ('quote_preparing', 'عرض سعر قيد الإعداد', 'Quote in preparation', 5),
  ('quote_sent', 'تم إرسال العرض', 'Quote sent', 6),
  ('negotiating', 'قيد التفاوض', 'Negotiating', 7),
  ('contracted', 'تم التعاقد', 'Contracted', 8),
  ('not_suitable', 'غير مناسب حاليًا', 'Not suitable now', 9),
  ('closed', 'مغلق', 'Closed', 10)
) as v(key, label_ar, label_en, sort_order)
where not exists (select 1 from public.crm_statuses s where s.key = v.key);
-- ترحيل الحالات القديمة (الخمس الأولى) إلى الحالات الجديدة
update public.quotes set status = 'negotiating' where status = 'in_progress';
update public.quotes set status = 'contracted'  where status = 'completed';
update public.quotes set status = 'closed'      where status = 'archived';

-- أقسام الصفحة الرئيسية: الترتيب والإظهار (قابل للتعديل من لوحة التحكم)
insert into public.site_sections (key, visible, sort_order)
select v.* from (values
  ('trust', true, 1), ('intro', true, 2), ('services', true, 3), ('projects', true, 4), ('featured', true, 5), ('partners', true, 6),
  ('process', true, 7), ('why', true, 8), ('maintenance', true, 9), ('videos', true, 10), ('testimonials', true, 11), ('faq', true, 12), ('cta', true, 13), ('contact', true, 14)
) as v(key, visible, sort_order)
where not exists (select 1 from public.site_sections s where s.key = v.key);

-- ---------- 8) تحديث ذاكرة واجهة API (يحل: Could not find the table ... in the schema cache) ----------
notify pgrst, 'reload schema';

-- ---------- 9) تحقق سريع (يظهر جدول بالنتائج بعد التشغيل) ----------
select 'services (يجب 9)' as item, count(*)::text as value from public.services
union all select 'admins (يجب ≥ 1)', count(*)::text from public.admins
union all select 'maintenance_plans', count(*)::text from public.maintenance_plans
union all select 'buckets', string_agg(id || case when public then ' (عام)' else ' (خاص)' end, ', ') from storage.buckets where id in ('media','quote-files');

-- ---------- 10) اختياري: أضيفي نفسك مديرًا (أزيلي علامتي -- من السطرين وبدّلي البريد ثم شغّليهما) ----------
-- insert into public.admins (user_id) select id from auth.users where lower(email) = lower('your@email.com')
--   and not exists (select 1 from public.admins a where a.user_id = auth.users.id);
