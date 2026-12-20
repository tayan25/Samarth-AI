-- Disposable test database only.
begin;
insert into auth.users values ('10000000-0000-0000-0000-000000000001'),('10000000-0000-0000-0000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub='10000000-0000-0000-0000-000000000001';
insert into public.farm_ledger(crop,kind,amount_paise,entry_day) values ('Rice','expense',12550,'2026-12-17');
do $$ begin
 update public.farm_ledger set amount_paise=5000,revision=gen_random_uuid();
 if not found then raise exception 'Owner update failed'; end if;
 begin
 update public.farm_ledger set amount_paise=0;
 raise exception 'Invalid amount';
 exception when check_violation then null; end;
 begin
 insert into public.farm_ledger(user_id,crop,kind,amount_paise,entry_day)
 values('10000000-0000-0000-0000-000000000002','Rice','sale',100,'2026-12-17');
 raise exception 'Forged owner';
 exception when insufficient_privilege then null; end;
end $$;
set local request.jwt.claim.sub='10000000-0000-0000-0000-000000000002';
do $$ begin
 if exists(select from public.farm_ledger) then raise exception 'Cross-account read'; end if;
 update public.farm_ledger set crop='Other';
 if found then raise exception 'Cross-account update'; end if;
 delete from public.farm_ledger;
 if found then raise exception 'Cross-account delete'; end if;
end $$;
set local role anon;
do $$ begin
 perform 1 from public.farm_ledger;
 raise exception 'Anonymous access';
 exception when insufficient_privilege then null; end $$;
set local role authenticated;
set local request.jwt.claim.sub='10000000-0000-0000-0000-000000000001';
do $$ begin
 delete from public.farm_ledger;
 if not found then raise exception 'Owner deletion failed'; end if;
end $$;
rollback;
