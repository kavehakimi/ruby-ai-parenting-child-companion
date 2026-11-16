create table if not exists public.parent_general_messages (
  id bigint generated always as identity primary key,
  parent_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('parent', 'assistant')),
  content text not null check (char_length(trim(content)) between 1 and 2000),
  provider text not null default 'mock-ai-provider',
  created_at timestamptz not null default now()
);

create index if not exists parent_general_messages_parent_created_idx
  on public.parent_general_messages(parent_id, created_at);

alter table public.parent_general_messages enable row level security;

revoke all on table public.parent_general_messages from anon, authenticated;
grant select, insert on table public.parent_general_messages to authenticated;
grant usage, select on sequence public.parent_general_messages_id_seq to authenticated;

create policy "Parents can read their own general chat"
  on public.parent_general_messages
  for select
  to authenticated
  using ((select auth.uid()) = parent_id);

create policy "Parents can add to their own general chat"
  on public.parent_general_messages
  for insert
  to authenticated
  with check ((select auth.uid()) = parent_id);
