begin;
set local lock_timeout = '5s';
create table public.farm_ledger (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 kind text not null check(kind in ('expense','sale')),
 crop text not null check(char_length(trim(crop)) between 1 and 60),
 amount_paise bigint not null check(amount_paise between 1 and 99999999999),
 entry_day date not null check(entry_day between date '1900-01-01' and date '9999-12-31'),
 note text not null default '' check(char_length(note)<=140),
 revision uuid not null default gen_random_uuid()
);
create index farm_ledger_month on public.farm_ledger(user_id,entry_day,id);
alter table public.farm_ledger enable row level security;
revoke all on public.farm_ledger from public,anon,authenticated;
grant select,delete on public.farm_ledger to authenticated;
grant insert(id,user_id,kind,crop,amount_paise,entry_day,note),
 update(kind,crop,amount_paise,entry_day,note,revision) on public.farm_ledger to authenticated;
create policy own_ledger on public.farm_ledger for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
commit;
