begin;
set local lock_timeout='5s';
create table public.community_experts(
 user_id uuid primary key references auth.users on delete cascade,
 display_name text not null check(char_length(trim(display_name)) between 1 and 80),
 specialty text not null check(char_length(trim(specialty)) between 1 and 100)
);
create table public.community_posts(
 id uuid primary key default gen_random_uuid(),
 author uuid not null references auth.users on delete cascade,
 parent uuid references public.community_posts on delete cascade,
 region text not null check(char_length(region) between 1 and 80),
 category text not null check(category in ('question','discussion','story')),
 lang text not null check(lang in ('en','as','bn','gu','hi','kn','ml','mr','mni','or','pa','ta','te')),
 body text not null check(char_length(body) between 1 and 1500),
 hidden boolean not null default false,
 created_at timestamptz not null default now()
);
create index community_threads on public.community_posts(parent, created_at desc,id) where not hidden;
create index community_author on public.community_posts(author,created_at);
create table public.community_reports(
 post_id uuid references public.community_posts on delete cascade,
 reporter uuid references auth.users on delete cascade,
 reported_at timestamptz not null default now(),
 primary key(post_id,reporter)
);
alter table public.community_posts enable row level security;
alter table public.community_experts enable row level security;
alter table public.community_reports enable row level security;
revoke all on public.community_posts,public.community_experts,public.community_reports from public,anon,authenticated;
grant all on public.community_posts,public.community_experts,public.community_reports to service_role;

-- Reveal a stable alias and ownership flag, never a raw account identifier.
create function public.community_feed(thread_id uuid default null, area text default '',
 topic text default '', language_code text default '', page_no integer default 0)
returns table(id uuid, region text,category text,lang text,body text,created_at timestamptz,
 alias_code text,expert_name text,specialty text,mine boolean,reported boolean,replies bigint)
language sql stable security definer set search_path='' as $$
 select p.id,p.region,p.category,p.lang,p.body,p.created_at,
 left(md5('community:'||p.author::text),10),e.display_name,e.specialty,p.author=auth.uid(),
 exists(select from public.community_reports r where r.post_id=p.id and r.reporter=auth.uid()),
 (select count(*) from public.community_posts c where c.parent=p.id and not c.hidden)
 from public.community_posts p left join public.community_experts e on p.author=e.user_id
 where auth.uid() is not null and not hidden
 and coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'is_anonymous','false')='false'
 and (case when thread_id is null then p.parent is null
 else p.parent=thread_id and exists(select from public.community_posts root where root.id=thread_id and not root.hidden) end)
 and (area='' or strpos(lower(p.region),lower(trim(area)))>0)
 and (topic='' or p.category=topic)
 and (language_code='' or p.lang=language_code)
 order by p.created_at desc,p.id limit 11 offset 10*least(10000,greatest(0,page_no))
$$;

create function public.community_publish(content text,language_code text,area text default '',
 topic text default 'question',thread_id uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); result uuid;
begin
 if actor is null or content !~ '[^[:space:]]' or (thread_id is null and area !~ '[^[:space:]]')
 or nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'is_anonymous'='true'
 then raise exception 'Invalid post'; end if;
 perform pg_advisory_xact_lock(hashtext(actor::text));
 if (select count(*) from public.community_posts where author=actor and created_at>now()-interval '1 minute')>=6
 then raise exception 'Please wait'; end if;
 if thread_id is not null then
  select region,category into area,topic from public.community_posts
   where id=thread_id and parent is null and not hidden for share;
  if not found then raise exception 'Unavailable thread'; end if;
 end if;
 insert into public.community_posts(author,parent,region,category,lang,body)
 values(actor,thread_id,regexp_replace(trim(area),'[[:space:]]+',' ','g'),topic,language_code,trim(content)) returning id into result;
 return result;
end $$;

create function public.community_action(target uuid,operation text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'is_anonymous'='true' then return false; end if;
 if operation='delete' then
  delete from public.community_posts where id=target and author=auth.uid();
 elsif operation='report' then
  insert into public.community_reports(post_id,reporter)
   select id,auth.uid() from public.community_posts p
   where id=target and author<>auth.uid() and not hidden
   and (parent is null or exists(select from public.community_posts root where root.id=p.parent and not root.hidden))
   on conflict do nothing;
 else return false;
 end if;
 return found;
end $$;
revoke all on function public.community_feed(uuid,text,text,text,integer),
 public.community_publish(text,text,text,text,uuid),public.community_action(uuid,text) from public,anon,authenticated;
grant execute on function public.community_feed(uuid,text,text,text,integer),
 public.community_publish(text,text,text,text,uuid),public.community_action(uuid,text) to authenticated;
commit;
