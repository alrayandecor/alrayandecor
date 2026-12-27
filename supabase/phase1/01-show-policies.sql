select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where (schemaname='storage' and tablename='objects') or schemaname='public'
order by 1,2,3;
