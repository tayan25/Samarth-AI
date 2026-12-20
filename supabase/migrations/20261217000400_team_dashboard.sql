begin;
set local lock_timeout='5s';
create table public.team_admins(user_id uuid primary key references auth.users on delete cascade);
create table public.team_activity(
 day date, member text, locale text not null, helpful boolean, primary key(day,member)
);
create table public.team_usage(
 day date, feature text, requests bigint not null default 0, failures bigint not null default 0,
 calls bigint not null default 0, primary key(day,feature)
);
alter table public.team_admins enable row level security;
alter table public.team_activity enable row level security;
alter table public.team_usage enable row level security;
revoke all on public.team_admins,public.team_activity,public.team_usage from public,anon,authenticated,service_role;

create function public.team_visit(lang text, rating boolean default null) returns boolean
language plpgsql security definer set search_path='' as $$
declare d date := (now() at time zone 'Asia/Kolkata')::date;
begin
 if auth.uid() is null or lang is null or lang not in ('en','as','bn','gu','hi','kn','ml','mr','mni','or','pa','ta','te') then raise exception 'Invalid visit'; end if;
 insert into public.team_activity as a values(d,encode(sha256(convert_to(d::text||auth.uid()::text,'UTF8')),'hex'),lang,rating)
 on conflict(day,member) do update set locale=excluded.locale, helpful=coalesce(excluded.helpful,a.helpful);
 return exists(select from public.team_admins where user_id=auth.uid());
end $$;

create function public.team_record(feature_name text, failed boolean, used_ai boolean) returns void
language sql security definer set search_path='' as $$
 insert into public.team_usage as u values((now() at time zone 'Asia/Kolkata')::date,feature_name,1,failed::int,used_ai::int)
 on conflict(day,feature) do update set requests=u.requests+1, failures=u.failures+excluded.failures,calls=u.calls+excluded.calls;
$$;

create function public.team_summary(days integer default 7) returns jsonb
language plpgsql security definer set search_path='' as $$
declare today date := (now() at time zone 'Asia/Kolkata')::date;
begin
 if not exists(select from public.team_admins where user_id=auth.uid()) then raise insufficient_privilege; end if;
 if days is null or days not in (1,7,30) then raise exception 'Invalid range'; end if;
 return jsonb_build_object(
 'registered',(select count(*) from auth.users),
 'daily',(select jsonb_agg(to_jsonb(x) order by x.day desc) from
 (select today-i as day,count(a.member) active,count(*) filter(where helpful) positive,count(*) filter(where not helpful) negative
 from generate_series(0,days-1) i left join public.team_activity a on a.day=today-i group by i) x),
 'languages',(select jsonb_agg(to_jsonb(x) order by x.total desc) from
 (select locale,count(*) total from public.team_activity where day>today-days group by locale) x),
 'usage',(select jsonb_agg(to_jsonb(x) order by x.requests desc) from
 (select feature,sum(requests) requests,sum(failures) failures,sum(calls) calls from public.team_usage where day>today-days group by feature) x)
 );
end $$;
revoke all on function public.team_summary(integer),public.team_visit(text,boolean),public.team_record(text,boolean,boolean) from public,anon,authenticated,service_role;
grant execute on function public.team_summary(integer),public.team_visit(text,boolean) to authenticated;
grant execute on function public.team_record(text,boolean,boolean) to service_role;
commit;
