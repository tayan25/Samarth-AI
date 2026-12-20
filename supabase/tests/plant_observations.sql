-- Disposable database only.
begin;
insert into auth.users values ('10000000-0000-0000-0000-000000000001'),('10000000-0000-0000-0000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub='10000000-0000-0000-0000-000000000001';
insert into public.plant_observations(plant,crop,symptoms,damage,finding) values('A','Rice','spots',2,'spots');
do $$ begin
 if not exists(select from public.plant_observations) then raise exception 'Missing observation'; end if;
 begin
 insert into public.plant_observations(plant,crop,symptoms,damage,finding) values('A','Rice','spots',4,'spots');
 raise exception 'Invalid damage accepted';
 exception when check_violation then null; end;
 begin
 insert into public.plant_observations(user_id,plant,crop,symptoms,damage,finding)
 values('10000000-0000-0000-0000-000000000002','B','Rice','spots',1,'spots');
 raise exception 'Forged owner';
 exception when insufficient_privilege then null; end;
end $$;
set local request.jwt.claim.sub='10000000-0000-0000-0000-000000000002';
do $$ begin
 if exists(select from public.plant_observations) then raise exception 'Other account read'; end if;
 delete from public.plant_observations;
 if found then raise exception 'Other account delete'; end if;
end $$;
set local role anon;
do $$ begin
 perform 1 from public.plant_observations;
 raise exception 'Anonymous read';
 exception when insufficient_privilege then null; end $$;
set local role authenticated;
set local request.jwt.claim.sub='10000000-0000-0000-0000-000000000001';
do $$ begin
 delete from public.plant_observations;
 if not found then raise exception 'Owner deletion failed'; end if;
end $$;
rollback;
