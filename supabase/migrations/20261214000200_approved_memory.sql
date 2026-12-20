begin;
set local lock_timeout = '5s';
alter table public.farm_preferences
  add column memory_enabled boolean not null default false,
  add column facts varchar(160)[] not null default '{}',
  add constraint farm_fact_limits check (
    cardinality(facts) <= 5 and coalesce(array_ndims(facts), 1) = 1
    and array_position(facts, null) is null
  );
commit;
