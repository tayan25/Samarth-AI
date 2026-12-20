-- Read only. Run as the project owner in the Supabase SQL editor.
-- No profile rows, tokens or conversation content are selected.
select c.relname, c.relrowsecurity as rls_enabled, c.relforcerowsecurity as forced,
       r.rolname, has_any_column_privilege(r.oid,c.oid,'SELECT') as can_read,
       has_any_column_privilege(r.oid,c.oid,'INSERT') as can_insert,
       has_any_column_privilege(r.oid,c.oid,'UPDATE') as can_update,
       has_table_privilege(r.oid,c.oid,'DELETE') as can_delete
from pg_class c join pg_namespace n on n.oid=c.relnamespace
cross join pg_roles r
where n.nspname='public' and c.relkind in ('r','p','v','m')
and r.rolname in ('anon','authenticated','service_role')
order by c.relname,r.rolname;

select tablename,policyname,roles,cmd,permissive,qual,with_check
from pg_policies where schemaname='public' order by tablename,policyname;

select column_name,data_type from information_schema.columns
where table_schema='public' and table_name='profiles' order by ordinal_position;

select p.oid::regprocedure as routine, p.prosecdef as security_definer,
       has_function_privilege('anon',p.oid,'execute') as anonymous_execute,
       has_function_privilege('authenticated',p.oid,'execute') as signed_in_execute
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and (p.prosecdef or p.proname='match_knowledge_documents');
