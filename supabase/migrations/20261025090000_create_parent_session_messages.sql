create table if not exists public.parent_session_messages (
  id bigint generated always as identity primary key,
  parent_id uuid not null references auth.users(id) on delete cascade,
  child_id uuid not null references public.children(id) on delete cascade,
  session_id bigint not null references public.story_sessions(id) on delete cascade,
  role text not null check (role in ('parent', 'assistant')),
  content text not null check (char_length(trim(content)) between 1 and 2000),
  provider text not null default 'mock-ai-provider',
  created_at timestamptz not null default now()
);

create index if not exists parent_session_messages_parent_session_created_idx
  on public.parent_session_messages(parent_id, session_id, created_at);
create index if not exists parent_session_messages_child_idx
  on public.parent_session_messages(child_id);
create index if not exists parent_session_messages_session_idx
  on public.parent_session_messages(session_id);

alter table public.parent_session_messages enable row level security;

revoke all on table public.parent_session_messages from anon, authenticated;
grant select, insert on table public.parent_session_messages to authenticated;
grant usage, select on sequence public.parent_session_messages_id_seq to authenticated;

create policy "Parents can read their session chat"
  on public.parent_session_messages
  for select
  to authenticated
  using ((select auth.uid()) = parent_id);

create policy "Parents can add messages to their own session chat"
  on public.parent_session_messages
  for insert
  to authenticated
  with check (
    (select auth.uid()) = parent_id
    and exists (
      select 1
      from public.story_sessions session
      where session.id = parent_session_messages.session_id
        and session.child_id = parent_session_messages.child_id
        and session.parent_id = (select auth.uid())
    )
  );
