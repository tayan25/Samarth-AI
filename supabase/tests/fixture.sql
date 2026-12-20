-- Disposable empty PostgreSQL databases only. Never run on Supabase.
create role anon;create role authenticated;create role service_role bypassrls;
create schema auth;grant usage on schema auth to authenticated,anon;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create table public.profiles (id uuid primary key, full_name text,phone text,email text,village text,district text,state text,occupation text,business_status text,business_type text,updated_at timestamptz,admin_only boolean);
grant all on public.profiles to anon, authenticated;
create policy permissive_fixture on public.profiles using(true) with check(true);
