begin;
set local lock_timeout = '5s';
create table public.conversation_memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.farm_preferences(user_id) on delete cascade,
  category text not null check (category in ('crop','preference','problem')),
  note text not null check (length(trim(note)) between 1 and 240),
  source_day date not null,
  expires_on date,
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  check (expires_on is null or expires_on > source_day),
  unique(user_id, note, source_day)
);
create index conversation_memories_recent on public.conversation_memories(user_id,source_day desc);
alter table public.conversation_memories enable row level security;
revoke all on public.conversation_memories from public, anon, authenticated;
grant select, delete, insert(user_id,category,note,source_day,expires_on),
  update(category,note,expires_on,revision) on public.conversation_memories to authenticated;
grant select on public.conversation_memories to service_role;
create policy read_own on public.conversation_memories for select to authenticated
  using (user_id=(select auth.uid()));
create policy forget_own on public.conversation_memories for delete to authenticated
  using (user_id=(select auth.uid()));
create policy approve_own on public.conversation_memories for insert to authenticated
  with check (user_id=(select auth.uid()) and exists (
    select 1 from public.farm_preferences where user_id=(select auth.uid()) and memory_enabled
  ));
create policy edit_own on public.conversation_memories for update to authenticated
  using (user_id=(select auth.uid()))
  with check (user_id=(select auth.uid()) and exists (
    select 1 from public.farm_preferences where user_id=(select auth.uid()) and memory_enabled
  ));
commit;
