create table public.parent_feedback (
  id bigint generated always as identity primary key,
  parent_id uuid not null references auth.users(id) on delete cascade,
  child_id uuid not null references public.children(id) on delete cascade,
  session_id bigint not null references public.story_sessions(id) on delete cascade,
  rating smallint not null check (rating between 1 and 3),
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint parent_feedback_one_per_session unique (session_id),
  constraint parent_feedback_comment_length check (comment is null or char_length(comment) <= 1000)
);

alter table public.parent_feedback enable row level security;

revoke all on table public.parent_feedback from anon;
grant select, insert, update on table public.parent_feedback to authenticated;

create policy "parents_select_own_feedback"
on public.parent_feedback for select
to authenticated
using ((select auth.uid()) = parent_id);

create policy "parents_insert_own_feedback"
on public.parent_feedback for insert
to authenticated
with check (
  (select auth.uid()) = parent_id
  and exists (
    select 1 from public.children
    where children.id = parent_feedback.child_id
      and children.parent_id = (select auth.uid())
  )
  and exists (
    select 1 from public.story_sessions
    where story_sessions.id = parent_feedback.session_id
      and story_sessions.parent_id = (select auth.uid())
      and story_sessions.child_id = parent_feedback.child_id
  )
);

create policy "parents_update_own_feedback"
on public.parent_feedback for update
to authenticated
using ((select auth.uid()) = parent_id)
with check (
  (select auth.uid()) = parent_id
  and exists (
    select 1 from public.children
    where children.id = parent_feedback.child_id
      and children.parent_id = (select auth.uid())
  )
  and exists (
    select 1 from public.story_sessions
    where story_sessions.id = parent_feedback.session_id
      and story_sessions.parent_id = (select auth.uid())
      and story_sessions.child_id = parent_feedback.child_id
  )
);
