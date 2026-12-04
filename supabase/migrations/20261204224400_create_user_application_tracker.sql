-- Application tracker: each signed-in user owns only their own records.
create table if not exists public.user_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  status text not null default 'saved'
    check (status in ('saved','applied','shortlisted','interview','successful','rejected')),
  notes text,
  applied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, opportunity_id)
);

create index if not exists user_applications_user_updated_idx
  on public.user_applications (user_id, updated_at desc);

alter table public.user_applications enable row level security;
revoke all on table public.user_applications from anon, authenticated;
grant select, insert, update, delete on table public.user_applications to authenticated;

drop policy if exists "Users can view their own applications" on public.user_applications;
create policy "Users can view their own applications"
  on public.user_applications for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Users can add their own applications" on public.user_applications;
create policy "Users can add their own applications"
  on public.user_applications for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update their own applications" on public.user_applications;
create policy "Users can update their own applications"
  on public.user_applications for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete their own applications" on public.user_applications;
create policy "Users can delete their own applications"
  on public.user_applications for delete to authenticated
  using ((select auth.uid()) = user_id);
