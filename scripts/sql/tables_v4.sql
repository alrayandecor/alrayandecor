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

