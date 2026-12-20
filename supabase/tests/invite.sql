begin;
alter table auth.users add column email text, add column email_confirmed_at timestamptz, add column deleted_at timestamptz, add column is_anonymous boolean default false;
create table auth.identities(user_id uuid,provider text,identity_data jsonb);
insert into auth.users(id,email,email_confirmed_at) values ('20000000-0000-0000-0000-000000000001','test@example.org',now());
insert into auth.identities select id,'google','{"email":"test@example.org","email_verified":false}'::jsonb from auth.users;
insert into public.team_invites values('test@example.org',now()+interval '1 hour');
set local request.jwt.claim.sub='20000000-0000-0000-0000-000000000001';
set local role authenticated;
do $$ begin
 begin perform 1 from public.team_invites; raise exception 'visible'; exception when insufficient_privilege then null; end;
 if public.team_visit('en') then raise exception 'unverified'; end if;
end $$;
reset role;
update auth.identities set identity_data='{"email":"test@example.org","email_verified":true}';
set local role authenticated;
do $$ begin
 if not public.team_visit('en') then raise exception 'not accepted'; end if;
 perform public.team_summary();
end $$;
reset role;
delete from public.team_admins;
do $$ begin if public.team_visit('en') then raise exception 'reused'; end if; end $$;
rollback;
