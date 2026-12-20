-- Disposable PostgreSQL only. Load fixture.sql and the checklist migration first.
begin;
insert into auth.users values ('10000000-0000-0000-0000-000000000001'),('10000000-0000-0000-0000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub='10000000-0000-0000-0000-000000000001';
insert into public.application_checklists(program) values ('pmkisan'),('mudra');
do $$ begin
 if exists(select from public.application_checklists where remind_on is not null) then raise exception 'Reminder enabled'; end if;
 update public.application_checklists set ready=array['mobile'],stage='submitted',remind_on='2027-01-01' where program='pmkisan';
 if not found then raise exception 'Owner update failed'; end if;
 begin
 update public.application_checklists set ready=array['private text'];
 raise exception 'Invalid document';
 exception when check_violation then null; end;
 begin
 insert into public.application_checklists(user_id,program) values('10000000-0000-0000-0000-000000000002','scheme');
 raise exception 'Forged insert';
 exception when insufficient_privilege then null; end;
end $$;
set local request.jwt.claim.sub='10000000-0000-0000-0000-000000000002';
do $$ begin
 if exists(select from public.application_checklists) then raise exception 'Leaked rows'; end if;
 update public.application_checklists set stage='closed';
 if found then raise exception 'Cross-account update'; end if;
 delete from public.application_checklists;
 if found then raise exception 'Cross-account delete'; end if;
 insert into public.application_checklists(program) values('pmkisan');
end $$;
set local role anon;
do $$ begin
 perform 1 from public.application_checklists;
 raise exception 'Anonymous read';
 exception when insufficient_privilege then null;
end $$;
set local role authenticated;
set local request.jwt.claim.sub='10000000-0000-0000-0000-000000000001';
do $$ begin
 delete from public.application_checklists where stage='submitted' and ready=array['mobile'] and remind_on='2027-01-01';
 if not found then raise exception 'Owner progress lost'; end if;
end $$;
rollback;
