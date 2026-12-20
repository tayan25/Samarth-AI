-- Disposable PostgreSQL only.
begin;
insert into auth.users values('10000000-0000-0000-0000-000000000001'),('10000000-0000-0000-0000-000000000002');
insert into public.community_experts values('10000000-0000-0000-0000-000000000002','Test expert','Rice');
set local role anon;
do $$ begin
 begin perform public.community_feed(); raise exception 'Anonymous feed'; exception when insufficient_privilege then null; end;
 begin perform public.community_publish('bad','en','Test'); raise exception 'Anonymous posting'; exception when insufficient_privilege then null; end;
end $$;
set local role authenticated;
set local request.jwt.claim.sub='10000000-0000-0000-0000-000000000001';
do $$ begin
 begin insert into public.community_experts values(auth.uid(),'Fake','Fake'); raise exception 'Forged badge'; exception when insufficient_privilege then null; end;
 begin perform 1 from public.community_posts; raise exception 'Raw posts'; exception when insufficient_privilege then null; end;
 perform public.community_publish('ধান','bn','Nadia','story');
 if not exists(select from public.community_feed(null,'nad','story','bn') where mine and expert_name is null) then raise exception 'Missing post'; end if;
 if exists(select from public.community_feed(null,'Delhi')) then raise exception 'Filter'; end if;
end $$;
set local request.jwt.claim.sub='10000000-0000-0000-0000-000000000002';
do $$ declare root uuid; answer uuid; begin
 select id into strict root from public.community_feed() where not mine;
 if public.community_action(root,'delete') then raise exception 'Other user delete'; end if;
 if not public.community_action(root,'report') then raise exception 'Report failed'; end if;
 answer:=public.community_publish('Reply','hi','Other','question',root);
 if not exists(select from public.community_feed(root) where expert_name='Test expert' and region='Nadia' and category='story') then raise exception 'Reply'; end if;
 begin perform public.community_publish('Nested','en','','',answer); raise exception 'Nested reply'; exception when raise_exception then if sqlerrm<>'Unavailable thread' then raise; end if; end;
end $$;
set local request.jwt.claim.sub='10000000-0000-0000-0000-000000000001';
do $$ declare root uuid; begin
 begin perform 1 from public.community_reports; raise exception 'Private reports'; exception when insufficient_privilege then null; end;
 select id into strict root from public.community_feed() where mine and not reported and replies=1;
 if not public.community_action(root,'delete') then raise exception 'Delete'; end if;
 if exists(select from public.community_feed(root)) then raise exception 'Reply survived deletion'; end if;
end $$;
rollback;
