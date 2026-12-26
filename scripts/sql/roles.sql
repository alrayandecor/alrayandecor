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

