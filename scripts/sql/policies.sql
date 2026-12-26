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

