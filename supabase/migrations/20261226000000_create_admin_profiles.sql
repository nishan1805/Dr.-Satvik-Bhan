-- Staff profiles for the admin panel. Email and password stay in auth.users.
create type public.admin_role as enum ('SUPER_ADMIN', 'ADMIN');

create table public.admin_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 120),
  role public.admin_role not null default 'ADMIN',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger admin_profiles_set_updated_at
before update on public.admin_profiles
for each row execute function public.set_updated_at();

-- Only the server (service role) may touch profiles: RLS is on and there are no policies.
alter table public.admin_profiles enable row level security;
revoke all on public.admin_profiles from anon, authenticated;
grant select, insert, update, delete on public.admin_profiles to service_role;
