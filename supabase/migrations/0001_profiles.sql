begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null check (role in ('job_seeker', 'employer', 'admin')),
  full_name text,
  location text,
  availability text,
  onboarding_completed boolean not null default false,
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Least privilege: an authenticated client cannot modify ownership, email,
-- role, moderation status, or timestamps. Trusted database operators can.
revoke all on public.profiles from public, anon, authenticated;
grant select on public.profiles to authenticated;
grant insert (id, email, role, full_name, location, availability)
  on public.profiles to authenticated;
grant update (full_name, location, availability, onboarding_completed)
  on public.profiles to authenticated;

create policy profiles_select_own on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check (
    (select auth.uid()) = id
    and role in ('job_seeker', 'employer')
    and status = 'active'
    and onboarding_completed = false
    and lower(email) = lower((select auth.jwt() ->> 'email'))
  );

create policy profiles_update_own on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create function public.webhub_hire_profiles_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.webhub_hire_profiles_updated_at()
  from public, anon, authenticated;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.webhub_hire_profiles_updated_at();

commit;
