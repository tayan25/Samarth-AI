begin;
set local lock_timeout = '5s';
create table public.farm_plots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  label text not null check (length(trim(label)) between 1 and 60),
  crop text not null check (length(trim(crop)) between 1 and 60),
  sown date,
  interval_days smallint not null check (interval_days in (1,2,3,7)),
  next_due date not null,
  remind boolean not null default false,
  last_action text check (last_action in ('done','dismissed','postponed')),
  acted_on date,
  check ((acted_on is null) = (last_action is null)),
  check (next_due >= sown and next_due > acted_on)
);
create index farm_plots_due on public.farm_plots (user_id,next_due,id);
alter table public.farm_plots enable row level security;
revoke all on public.farm_plots from public,anon,authenticated;
grant select,delete on public.farm_plots to authenticated;
grant insert(user_id,label,crop,sown,interval_days,next_due,remind),
      update(next_due,last_action,acted_on,remind) on public.farm_plots to authenticated;
create policy own_plots on public.farm_plots for all to authenticated
  using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
commit;
