-- Review audit.sql first. Requires public.profiles.id to be the auth user's UUID.
-- This app edits only its own profiles. Review other applications before applying.
begin;
set local lock_timeout = '5s';

do $$
begin
  if not exists (select 1 from information_schema.columns
                 where table_schema='public' and table_name='profiles'
                 and column_name='id' and data_type='uuid') then
    raise exception 'Expected public.profiles.id uuid';
  end if;
end $$;

alter table public.profiles enable row level security;

-- Restrictive guard also applies to older permissive policies. Keep those
-- policies for review instead of silently dropping other applications' rules.
create policy samarth_profile_boundary on public.profiles
  as restrictive for all to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
create policy samarth_block_anonymous on public.profiles
  as restrictive for all to anon using (false) with check (false);
create policy samarth_profile_read on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy samarth_profile_create on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy samarth_profile_edit on public.profiles
  for update to authenticated using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

revoke all on table public.profiles from public, anon, authenticated;
-- Remove prior column grants as well as table-level grants.
do $$
declare cols text;
begin
  select string_agg(quote_ident(column_name), ', ') into cols
    from information_schema.columns where table_schema='public' and table_name='profiles';
  execute format('revoke all (%s) on table public.profiles from public, anon, authenticated', cols);
end $$;
grant select (id, full_name, phone, email, village, district, state, occupation,
  business_status, business_type, updated_at) on public.profiles to authenticated;
grant insert (id, full_name, phone, email, village, district, state, occupation,
  business_status, business_type, updated_at) on public.profiles to authenticated;
-- PostgREST upsert includes id in the conflict update. WITH CHECK binds it to auth.uid().
grant update (id, full_name, phone, email, village, district, state, occupation,
  business_status, business_type, updated_at) on public.profiles to authenticated;
commit;
