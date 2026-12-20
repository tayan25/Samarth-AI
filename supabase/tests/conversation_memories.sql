begin;
insert into auth.users values ('35000000-0000-0000-0000-000000000001'),('35000000-0000-0000-0000-000000000002');
insert into public.farm_preferences(user_id,memory_enabled)
 values ('35000000-0000-0000-0000-000000000001',true),('35000000-0000-0000-0000-000000000002',false);
set local role authenticated;
set local request.jwt.claim.sub='35000000-0000-0000-0000-000000000001';
insert into public.conversation_memories(user_id,category,note,source_day)
 values(auth.uid(),'crop','Tomato',current_date);
update public.conversation_memories set note='Tomatoes',revision=2 where revision=1;
set local request.jwt.claim.sub='35000000-0000-0000-0000-000000000002';
do $$begin
 if exists(select from public.conversation_memories) then raise exception 'cross-account read'; end if;
 delete from public.conversation_memories;
 if found then raise exception 'cross-account delete'; end if;
 update public.conversation_memories set note='Other';
 if found then raise exception 'cross-account edit'; end if;
 begin
  insert into public.conversation_memories(user_id,category,note,source_day) values(auth.uid(),'crop','Tomato',current_date);
  raise exception 'opt-out bypass';
 exception when insufficient_privilege then null; end;
end$$;
set local request.jwt.claim.sub='35000000-0000-0000-0000-000000000001';
update public.farm_preferences set memory_enabled=false;
do $$begin
 delete from public.conversation_memories where note='Tomatoes' and revision=2;
 if not found then raise exception 'cannot forget after opt-out'; end if;
 if has_table_privilege('anon','public.conversation_memories','SELECT') then raise exception 'anonymous access'; end if;
end$$;
rollback;
