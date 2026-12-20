begin;
set local lock_timeout = '5s';
create table public.plant_observations (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 plant text not null check(char_length(trim(plant)) between 1 and 60),
 crop text not null check(char_length(trim(crop)) between 1 and 80),
 symptoms text not null check(char_length(trim(symptoms)) between 1 and 400),
 damage smallint not null check(damage between 0 and 3),
 finding text not null check(finding in ('unclear','healthy','uncertain','pests','water','spots','nutrients')),
 observed_at timestamptz not null default now()
);
create index observations_by_owner on public.plant_observations(user_id, observed_at desc, id);
alter table public.plant_observations enable row level security;
revoke all on public.plant_observations from public,anon,authenticated;
grant select,delete on public.plant_observations to authenticated;
grant insert(user_id,plant,crop,symptoms,damage,finding) on public.plant_observations to authenticated;
create policy own_observations on public.plant_observations for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
commit;
