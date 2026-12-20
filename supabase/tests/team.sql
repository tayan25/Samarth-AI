begin;
insert into auth.users values('20000000-0000-0000-0000-000000000001'),('20000000-0000-0000-0000-000000000002');
insert into public.team_admins values('20000000-0000-0000-0000-000000000002');
set local role anon;
do $$ begin
 begin perform public.team_summary(); raise exception 'guest access'; exception when insufficient_privilege then null; end;
end $$;
set local role service_role;
select public.team_record('voice',false,true);
select public.team_record('voice',true,false);
set local role authenticated;
set local request.jwt.claim.sub='20000000-0000-0000-0000-000000000001';
do $$ begin
 begin perform public.team_summary(); raise exception 'member access'; exception when insufficient_privilege then null; end;
 begin insert into public.team_admins values(auth.uid()); raise exception 'promotion'; exception when insufficient_privilege then null; end;
 begin perform public.team_record('voice',true,true); raise exception 'fake usage'; exception when insufficient_privilege then null; end;
 begin perform 1 from public.team_activity; raise exception 'raw data'; exception when insufficient_privilege then null; end;
 if public.team_visit('en',false) then raise exception 'unexpected admin'; end if;
 perform public.team_visit('bn',true);
 perform public.team_visit('bn');
end $$;
set local request.jwt.claim.sub='20000000-0000-0000-0000-000000000002';
do $$ declare r jsonb:=public.team_summary(); begin
 if r#>>'{daily,0,active}' is distinct from '1' or r#>>'{daily,0,positive}' is distinct from '1'
 or r#>>'{languages,0,locale}' is distinct from 'bn' or r#>>'{usage,0,failures}' is distinct from '1'
 or r#>>'{usage,0,calls}' is distinct from '1' or r#>>'{usage,0,requests}' is distinct from '2' then raise exception 'incorrect totals'; end if;
end $$;
rollback;
