begin;
set local lock_timeout = '5s';
create table public.application_checklists (
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 program text not null check (program in ('pmkisan','mudra','scheme','loan')),
 ready text[] not null default '{}' check (
   cardinality(ready) <= 4 and
   ready <@ case program
     when 'pmkisan' then array['aadhaar','mobile','land','bank']
     when 'mudra' then array['identity','address','proposal','bank']
     else array['requirements','copies','review']
   end
 ),
 stage text not null default 'preparing' check(stage in ('preparing','submitted','closed')),
 remind_on date check (remind_on between date '2026-01-01' and date '9999-12-31'),
 revision uuid not null default gen_random_uuid(),
 primary key (user_id,program)
);
alter table public.application_checklists enable row level security;
revoke all on public.application_checklists from public,anon,authenticated;
grant select,delete on public.application_checklists to authenticated;
grant insert(user_id,program,ready,stage,remind_on),update(ready,stage,remind_on,revision)
 on public.application_checklists to authenticated;
create policy own_checklists on public.application_checklists for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
commit;
