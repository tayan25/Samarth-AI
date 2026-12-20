-- Disposable database only. Run after tests/fixture.sql and both farm migrations.
begin;
insert into auth.users values ('10000000-0000-0000-0000-000000000001'),('10000000-0000-0000-0000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub='10000000-0000-0000-0000-000000000001';
insert into public.farm_preferences(user_id,crops,area,irrigation) values(auth.uid(),'Rice','2 acres','Canal');
do $$ begin
  if exists(select from public.farm_preferences where memory_enabled or cardinality(facts)>0) then raise exception 'Unexpected memory'; end if;
  begin
    update public.farm_preferences set facts=array_fill('x'::text,array[6]);
    raise exception 'Too many facts';
  exception when check_violation then null; end;
end $$;
update public.farm_preferences set memory_enabled=true, facts=array['Tomato pots'];
do $$ begin
  begin
    insert into public.farm_exchanges(user_id,question,answer) values(auth.uid(),'Q','A');
    raise exception 'History enabled without consent';
  exception when insufficient_privilege then null; end;
end $$;
update public.farm_preferences set save_history=true where user_id=auth.uid();
insert into public.farm_exchanges(user_id,question,answer) values(auth.uid(),'Q','A');
set local request.jwt.claim.sub='10000000-0000-0000-0000-000000000002';
do $$ begin
  if exists(select from public.farm_preferences) or exists(select from public.farm_exchanges) then raise exception 'Cross-account read'; end if;
  update public.farm_preferences set facts='{}';
  if found then raise exception 'Cross-account edit'; end if;
  delete from public.farm_exchanges;
  if found then raise exception 'Cross-account deletion'; end if;
end $$;
set local role anon;
set local request.jwt.claim.sub='';
do $$ begin
  begin
    perform 1 from public.farm_preferences;
    raise exception 'Anonymous preference read';
  exception when insufficient_privilege then null; end;
end $$;
set local role authenticated;
set local request.jwt.claim.sub='10000000-0000-0000-0000-000000000001';
do $$ begin
  if not exists(select from public.farm_preferences where crops='Rice' and area='2 acres' and irrigation='Canal') then raise exception 'Profile lost'; end if;
  update public.farm_preferences set save_history=false;
  begin
    insert into public.farm_exchanges(user_id,question,answer) values(auth.uid(),'unexpected','reply');
    raise exception 'Opt-out ignored';
  exception when insufficient_privilege then null; end;
  delete from public.farm_exchanges;
  if not found then raise exception 'Owner cannot delete'; end if;
  if not exists(select from public.farm_preferences where facts[1]='Tomato pots') then raise exception 'Missing fact'; end if;
  update public.farm_preferences set facts='{}',memory_enabled=false;
end $$;
set local role anon;
do $$ begin
  begin
    perform 1 from public.farm_exchanges;
    raise exception 'Anonymous read';
  exception when insufficient_privilege then null; end;
end $$;
rollback;
