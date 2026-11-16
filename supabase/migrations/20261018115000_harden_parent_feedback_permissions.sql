revoke all on table public.parent_feedback from authenticated;
grant select, insert, update on table public.parent_feedback to authenticated;

create index parent_feedback_parent_created_idx
  on public.parent_feedback (parent_id, created_at desc);

create index parent_feedback_child_idx
  on public.parent_feedback (child_id);
