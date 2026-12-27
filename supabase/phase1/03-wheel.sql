create table if not exists public.wheel_spins (
  id uuid primary key default gen_random_uuid(),
  visitor text not null, ip_hash text not null, day date not null,
  slot int not null check (slot between 0 and 5), code text unique, quote_id uuid,
  created_at timestamptz not null default now(), unique (visitor, day)
);
create index if not exists wheel_ip_day on public.wheel_spins(ip_hash, day);
alter table public.wheel_spins enable row level security;
revoke all on public.wheel_spins from anon, authenticated;
grant all on public.wheel_spins to service_role;
notify pgrst, 'reload schema';
