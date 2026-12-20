-- Only run on a disposable local database after applying the migration
-- to a profiles fixture without foreign keys. Rolls back all test rows.
begin;
insert into public.profiles (id, full_name) values
  ('11111111-1111-4111-8111-111111111111', 'First'),
  ('22222222-2222-4222-8222-222222222222', 'Second');
set local role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true);
do $$
declare changed integer;
begin
  if (select count(id) from public.profiles) <> 1 then raise exception 'Unexpected visibility'; end if;
  if (select full_name from public.profiles) <> 'First' then raise exception 'Wrong profile'; end if;
  update public.profiles set full_name='Forbidden' where id='22222222-2222-4222-8222-222222222222';
  get diagnostics changed = row_count;
  if changed <> 0 then raise exception 'Cross-account write'; end if;
  begin
    insert into public.profiles (id,full_name) values ('33333333-3333-4333-8333-333333333333','Other');
    raise exception 'Cross-account insert';
  exception when insufficient_privilege then null;
  end;
  insert into public.profiles (id,full_name) values (auth.uid(),'Updated')
  on conflict (id) do update set id=excluded.id, full_name=excluded.full_name;
  if (select full_name from public.profiles) <> 'Updated' then raise exception 'Own upsert failed'; end if;
end $$;
select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',true);
do $$
begin
  if (select full_name from public.profiles) is distinct from 'Second' then raise exception 'Second profile changed'; end if;
end $$;
set local role anon;
do $$
begin
  begin
    perform id from public.profiles;
    if found then raise exception 'Anonymous access'; end if;
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
