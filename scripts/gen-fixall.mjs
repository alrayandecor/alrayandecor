// يولّد supabase/fix-all.sql (ملف واحد شامل ومتكرر التشغيل بأمان). التشغيل: node scripts/gen-fixall.mjs
import fs from 'node:fs';
import { otherService } from '../src/config/otherService.js';
const services = JSON.parse(fs.readFileSync('src/config/services.data.json', 'utf8'));
const plans = JSON.parse(fs.readFileSync('src/config/plans.data.json', 'utf8'));
const read = (f) => fs.readFileSync('scripts/sql/' + f, 'utf8');
const q = (s) => `$$${s}$$`;
const arr = (a) => `ARRAY[${a.map(q).join(',')}]::text[]`;
const all = [...services.map((s) => ({ ...s, is_other: false })), { ...otherService, is_other: true }];
const svcValues = all.map((s) => `  (${q(s.slug)}, ${s.sort}, ${q(s.title_ar)}, ${q(s.title_en)}, ${q(s.short_ar)}, ${q(s.short_en)}, ${q(s.summary_ar)}, ${q(s.summary_en)}, ${arr(s.items_ar)}, ${arr(s.items_en)}, ${s.is_other})`).join(',\n');
const planValues = plans.map((p) => `  (${p.sort}, ${q(p.name_ar)}, ${q(p.name_en)}, ${q(p.audience_ar)}, ${q(p.audience_en)}, ${arr(p.features_ar)}, ${arr(p.features_en)}, ${p.highlight})`).join(',\n');

const sql = `-- =====================================================================================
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

${read('roles.sql')}-- ---------- 2) الجداول (تُنشأ إن لم توجد، وتُضاف الأعمدة الناقصة إن وجدت) ----------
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

${read('tables_v4.sql')}-- ---------- 3) المشغّلات (حماية الخدمات الأساسية، سجل التعديلات، وقت التحديث) ----------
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

${read('policies.sql')}-- ---------- 6) الصلاحيات GRANT ----------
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
${svcValues}
) as v(slug, sort_order, title_ar, title_en, short_ar, short_en, summary_ar, summary_en, items_ar, items_en, is_other)
where not exists (select 1 from public.services s where s.slug = v.slug);
update public.services set is_other = true where slug = 'other';

insert into public.maintenance_plans (sort_order, name_ar, name_en, audience_ar, audience_en, features_ar, features_en, highlight)
select * from (values
${planValues}
) as v(sort_order, name_ar, name_en, audience_ar, audience_en, features_ar, features_en, highlight)
where not exists (select 1 from public.maintenance_plans);

${read('seed_v4.sql')}-- ---------- 8) تحديث ذاكرة واجهة API (يحل: Could not find the table ... in the schema cache) ----------
notify pgrst, 'reload schema';

-- ---------- 9) تحقق سريع (يظهر جدول بالنتائج بعد التشغيل) ----------
select 'services (يجب 9)' as item, count(*)::text as value from public.services
union all select 'admins (يجب ≥ 1)', count(*)::text from public.admins
union all select 'maintenance_plans', count(*)::text from public.maintenance_plans
union all select 'buckets', string_agg(id || case when public then ' (عام)' else ' (خاص)' end, ', ') from storage.buckets where id in ('media','quote-files');

-- ---------- 10) اختياري: أضيفي نفسك مديرًا (أزيلي علامتي -- من السطرين وبدّلي البريد ثم شغّليهما) ----------
-- insert into public.admins (user_id) select id from auth.users where lower(email) = lower('your@email.com')
--   and not exists (select 1 from public.admins a where a.user_id = auth.users.id);
`;
fs.writeFileSync('supabase/fix-all.sql', sql);
console.log('fix-all.sql written,', sql.split('\n').length, 'lines');
