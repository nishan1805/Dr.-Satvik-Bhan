-- Leads, and the part of `courses` they need. The Courses module adds its own columns later.
create extension if not exists pg_trgm with schema extensions;

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create type public.lead_status as enum ('NEW', 'CALLED', 'FOLLOW_UP', 'NOT_INTERESTED');
create type public.follow_up_channel as enum ('CALL', 'WHATSAPP', 'EMAIL');

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  phone text not null check (phone ~ '^\+91[0-9]{10}$'),
  email text,
  course_id uuid references public.courses (id) on delete set null,
  course_interest_label text,
  target_year smallint check (target_year between 2000 and 2100),
  message text check (char_length(message) <= 2000),
  status public.lead_status not null default 'NEW',
  notes jsonb not null default '[]'::jsonb check (jsonb_typeof(notes) = 'array'),
  follow_up_at timestamptz,
  follow_up_channel public.follow_up_channel,
  follow_up_note text,
  follow_up_reminded_at timestamptz,
  updated_by uuid references public.admin_profiles (id) on delete set null,
  received_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger courses_set_updated_at before update on public.courses
for each row execute function public.set_updated_at();
create trigger leads_set_updated_at before update on public.leads
for each row execute function public.set_updated_at();

create index courses_name_trgm on public.courses using gin (name extensions.gin_trgm_ops);
-- "Contains" search stays indexed on each searched column.
create index leads_name_trgm on public.leads using gin (full_name extensions.gin_trgm_ops);
create index leads_phone_trgm on public.leads using gin (phone extensions.gin_trgm_ops);
create index leads_course_label_trgm on public.leads
using gin (course_interest_label extensions.gin_trgm_ops);
create index leads_received on public.leads (received_at desc, id desc);
create index leads_status_received on public.leads (status, received_at desc);
create index leads_course_received on public.leads (course_id, received_at desc);
create index leads_phone on public.leads (phone);
create index leads_updated_by on public.leads (updated_by);

-- Appends in one statement, so two admins cannot overwrite each other's notes.
create function public.add_lead_note(p_lead_id uuid, p_author_id uuid, p_body text)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  update public.leads
  set notes = notes || jsonb_build_object(
        'id', gen_random_uuid(), 'body', p_body, 'author_id', p_author_id, 'created_at', now()
      ),
      updated_by = p_author_id
  where id = p_lead_id;
  return found;
end;
$$;

-- The follow-up and its activity note are saved together or not at all.
create function public.schedule_lead_follow_up(
  p_lead_id uuid,
  p_author_id uuid,
  p_at timestamptz,
  p_channel public.follow_up_channel,
  p_note text,
  p_activity text
)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  update public.leads
  set status = 'FOLLOW_UP',
      follow_up_at = p_at,
      follow_up_channel = p_channel,
      follow_up_note = p_note,
      follow_up_reminded_at = null
  where id = p_lead_id;
  if not found then
    return false;
  end if;
  return public.add_lead_note(p_lead_id, p_author_id, p_activity);
end;
$$;

-- Counts for the status tabs in one query. Its search must match what the list query matches.
create function public.lead_status_counts(
  p_pattern text,
  p_course_id uuid,
  p_from timestamptz,
  p_to timestamptz
)
returns table (status public.lead_status, total bigint)
language sql
stable
set search_path = ''
as $$
  select l.status, count(*)
  from public.leads l
  where (
      p_pattern is null
      or l.full_name ilike p_pattern
      or l.phone ilike p_pattern
      or l.course_interest_label ilike p_pattern
    )
    and (p_course_id is null or l.course_id = p_course_id)
    and (p_from is null or l.received_at >= p_from)
    and (p_to is null or l.received_at < p_to)
  group by l.status;
$$;

-- Only the server (service role) may touch these: RLS is on and there are no policies.
alter table public.courses enable row level security;
alter table public.leads enable row level security;
revoke all on public.courses, public.leads from anon, authenticated;
grant select, insert, update, delete on public.courses, public.leads to service_role;

revoke execute on function public.add_lead_note, public.schedule_lead_follow_up,
  public.lead_status_counts from public, anon, authenticated;
grant execute on function public.add_lead_note, public.schedule_lead_follow_up,
  public.lead_status_counts to service_role;
