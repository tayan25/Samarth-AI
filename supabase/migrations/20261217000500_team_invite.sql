begin;
set local lock_timeout='5s';
create table public.team_invites(
 email text primary key check(email=lower(email)), expires_at timestamptz not null
);
alter table public.team_invites enable row level security;
revoke all on public.team_invites from public,anon,authenticated,service_role;

alter function public.team_visit(text,boolean) rename to team_log_visit;
revoke all on function public.team_log_visit(text,boolean) from authenticated;
create function public.team_visit(lang text,rating boolean default null) returns boolean
language plpgsql security definer set search_path='' as $$
declare member_id uuid:=auth.uid();
begin
 if public.team_log_visit(lang,rating) then return true; end if;
 if exists(select from public.team_invites where expires_at>now()) then
   delete from public.team_invites t using auth.users u, auth.identities i
   where u.id=member_id and i.user_id=u.id and i.provider='google'
     and lower(i.identity_data->>'email')=t.email and i.identity_data->>'email_verified'='true'
     and lower(u.email)=t.email and u.email_confirmed_at is not null
     and u.deleted_at is null and not u.is_anonymous and t.expires_at>now();
   if found then
     insert into public.team_admins values(member_id) on conflict do nothing;
     return true;
   end if;
 end if;
 return false;
end $$;
revoke all on function public.team_visit(text,boolean) from public,anon,service_role;
grant execute on function public.team_visit(text,boolean) to authenticated;
commit;
