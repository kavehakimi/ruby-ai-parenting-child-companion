create schema if not exists private;

create table if not exists public.parent_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default 'والد',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.parent_profiles enable row level security;

revoke all on table public.parent_profiles from anon, authenticated;
grant select on table public.parent_profiles to authenticated;
grant update (is_active) on table public.parent_profiles to authenticated;

create policy "parents_select_own_profile"
on public.parent_profiles for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "admins_select_parent_profiles"
on public.parent_profiles for select
to authenticated
using (
  exists (
    select 1 from public.admin_users
    where admin_users.user_id = (select auth.uid())
  )
);

create policy "admins_update_parent_profiles"
on public.parent_profiles for update
to authenticated
using (
  exists (
    select 1 from public.admin_users
    where admin_users.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.admin_users
    where admin_users.user_id = (select auth.uid())
  )
);

create or replace function private.sync_parent_profile()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  insert into public.parent_profiles (user_id, email, full_name, created_at, updated_at)
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'والد'),
    coalesce(new.created_at, now()),
    now()
  )
  on conflict (user_id) do update
  set email = excluded.email,
      full_name = excluded.full_name,
      updated_at = now();
  return new;
end;
$$;

revoke all on function private.sync_parent_profile() from public, anon, authenticated;

create trigger sync_parent_profile_from_auth
after insert or update of email, raw_user_meta_data on auth.users
for each row execute function private.sync_parent_profile();

insert into public.parent_profiles (user_id, email, full_name, created_at, updated_at)
select
  users.id,
  users.email,
  coalesce(nullif(trim(users.raw_user_meta_data ->> 'full_name'), ''), 'والد'),
  users.created_at,
  now()
from auth.users as users
on conflict (user_id) do update
set email = excluded.email,
    full_name = excluded.full_name,
    updated_at = now();

create policy "admins_select_all_children"
on public.children for select
to authenticated
using (
  exists (
    select 1 from public.admin_users
    where admin_users.user_id = (select auth.uid())
  )
);

create policy "admins_update_all_children"
on public.children for update
to authenticated
using (
  exists (
    select 1 from public.admin_users
    where admin_users.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.admin_users
    where admin_users.user_id = (select auth.uid())
  )
);

grant select, update on table public.children to authenticated;

create index if not exists children_parent_id_idx on public.children(parent_id);
