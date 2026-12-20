-- Samarth AI production snapshot, 2026-12-14. Only for immediate rollback
-- after this migration. Recheck grants first if any other changes intervened.
begin;
set local lock_timeout = '5s';
drop policy samarth_profile_boundary on public.profiles;
drop policy samarth_block_anonymous on public.profiles;
drop policy samarth_profile_read on public.profiles;
drop policy samarth_profile_create on public.profiles;
drop policy samarth_profile_edit on public.profiles;
revoke all (id, full_name, phone, email, village, district, state, occupation,
  business_status, business_type, updated_at) on public.profiles from authenticated;
grant all privileges on table public.profiles to anon, authenticated;
-- RLS and the original three self-access policies were already enabled.
commit;
