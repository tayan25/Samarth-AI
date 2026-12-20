begin;
set local lock_timeout = '5s';
create table public.farm_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  crops text not null default '' check (length(crops)<=160),
  area text not null default '' check (length(area)<=60),
  irrigation text not null default '' check (length(irrigation)<=80),
  save_history boolean not null default false
);
create table public.farm_exchanges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.farm_preferences(user_id) on delete cascade,
  question text not null check (length(trim(question)) between 1 and 8000),
  answer text not null check (length(trim(answer)) between 1 and 32000),
  created_at timestamptz not null default now()
);
create index farm_exchanges_recent on public.farm_exchanges(user_id,created_at desc,id desc);
alter table public.farm_preferences enable row level security;
alter table public.farm_exchanges enable row level security;
revoke all on public.farm_preferences, public.farm_exchanges from public, anon, authenticated;
grant select,insert,update on public.farm_preferences to authenticated;
grant select,delete,insert (user_id,question,answer) on public.farm_exchanges to authenticated;
create policy own_farm on public.farm_preferences for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy own_exchanges on public.farm_exchanges for select to authenticated
 using ((select auth.uid())=user_id);
create policy forget_exchanges on public.farm_exchanges for delete to authenticated
 using ((select auth.uid())=user_id);
create policy opted_in on public.farm_exchanges for insert to authenticated
 with check ((select auth.uid())=user_id and exists (
   select 1 from public.farm_preferences where user_id=(select auth.uid()) and save_history
 ));
commit;
