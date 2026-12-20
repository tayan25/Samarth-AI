-- Disposable database only, after fixture.sql and the daily plan migration.
begin;
insert into auth.users values ('10000000-0000-0000-0000-000000000001'),('10000000-0000-0000-0000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub='10000000-0000-0000-0000-000000000001';
insert into public.farm_plots(label,crop,interval_days,next_due) values
  ('Roof','tomato',2,current_date),('Garden','mint',1,current_date);
do $$ begin
  if exists(select from public.farm_plots where remind) then raise exception 'Reminders on by default'; end if;
  update public.farm_plots set next_due=current_date+2, last_action='done',acted_on=current_date where crop='tomato';
  if not found then raise exception 'Owner cannot update'; end if;
  begin
    insert into public.farm_plots(user_id,label,crop,interval_days,next_due) values
    ('10000000-0000-0000-0000-000000000002','Other','mint',1,current_date);
    raise exception 'Spoofed insert';
  exception when insufficient_privilege then null; end;
end $$;
set local request.jwt.claim.sub='10000000-0000-0000-0000-000000000002';
do $$ begin
  if exists(select from public.farm_plots) then raise exception 'Cross-account read'; end if;
  update public.farm_plots set remind=true;
  if found then raise exception 'Cross-account update'; end if;
  delete from public.farm_plots;
  if found then raise exception 'Cross-account delete'; end if;
end $$;
set local role anon;
do $$ begin
  begin
    perform 1 from public.farm_plots;
    raise exception 'Anonymous access';
  exception when insufficient_privilege then null; end;
end $$;
set local role authenticated;
set local request.jwt.claim.sub='10000000-0000-0000-0000-000000000001';
do $$ begin
  if (select count(*) from public.farm_plots where next_due=current_date)<>1 or
     not exists(select from public.farm_plots where last_action='done' and crop='tomato') then raise exception 'Independent schedule failed'; end if;
end $$;
rollback;
