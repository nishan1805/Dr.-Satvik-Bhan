-- A batch is one scheduled run of a course. It keeps its own mode and price.
create type public.batch_status as enum ('OPEN', 'UPCOMING', 'CLOSED');
create type public.weekday as enum ('MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN');
create type public.live_class_access as enum ('LIVE_RECORDED', 'LIVE', 'RECORDED');

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses (id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  start_date date,
  class_days public.weekday[] not null default '{}',
  class_start_time time,
  class_end_time time,
  mode public.delivery_mode not null,
  fee_inr numeric(10, 2) check (fee_inr >= 0),
  original_fee_inr numeric(10, 2) check (original_fee_inr >= 0),
  venue text check (char_length(venue) <= 300),
  live_class_access public.live_class_access,
  status public.batch_status not null default 'UPCOMING',
  is_visible boolean not null default true,
  show_on_upcoming boolean not null default true,
  created_by uuid references public.admin_profiles (id) on delete set null,
  updated_by uuid references public.admin_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (original_fee_inr >= fee_inr),
  check (class_end_time > class_start_time)
);

create trigger batches_set_updated_at before update on public.batches
for each row execute function public.set_updated_at();

create index batches_list on public.batches (created_at desc, id desc);
create index batches_status on public.batches (status, created_at desc);
create index batches_course on public.batches (course_id);
create index batches_start_date on public.batches (start_date);
create index batches_created_by on public.batches (created_by);
create index batches_updated_by on public.batches (updated_by);
create index batches_name_trgm on public.batches using gin (name extensions.gin_trgm_ops);

-- The list searches the course's name too, and filters by month (0 means TBA).
create view public.batch_list with (security_invoker = true) as
select b.*, c.name as course_name,
  coalesce(extract(month from b.start_date), 0)::int as start_month
from public.batches b
left join public.courses c on c.id = b.course_id;

-- Counts for the status tabs under the same filters as the list.
create function public.batch_counts(
  p_pattern text, p_course_id uuid, p_mode public.delivery_mode, p_month int
)
returns table (status public.batch_status, total bigint)
language sql
stable
set search_path = ''
as $$
  select b.status, count(*)
  from public.batch_list b
  where (p_pattern is null or b.name ilike p_pattern or b.course_name ilike p_pattern)
    and (p_course_id is null or b.course_id = p_course_id)
    and (p_mode is null or b.mode = p_mode)
    and (p_month is null or b.start_month = p_month)
  group by b.status;
$$;

-- Deleting a course now also hides its batches; they are kept without a course.
create or replace function public.delete_courses(p_ids uuid[])
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_assets uuid[]; v_removed int;
begin
  select coalesce(array_agg(f.asset_id), '{}') into v_assets
  from public.courses c
  cross join lateral unnest(array[c.thumbnail_asset_id, c.brochure_asset_id]) as f(asset_id)
  where c.id = any(p_ids) and f.asset_id is not null;

  update public.batches set is_visible = false where course_id = any(p_ids);
  delete from public.courses where id = any(p_ids);
  get diagnostics v_removed = row_count;

  -- A feature or FAQ not saved for reuse has no other place to show.
  delete from public.features f where not f.is_reusable
    and not exists (select 1 from public.course_features l where l.feature_id = f.id);
  delete from public.faqs f where not f.is_reusable
    and not exists (select 1 from public.course_faqs l where l.faq_id = f.id);

  return jsonb_build_object(
    'removed', v_removed,
    'removed_paths', to_jsonb(public.remove_unused_media(v_assets))
  );
end;
$$;

alter table public.batches enable row level security;
revoke all on public.batches, public.batch_list from anon, authenticated;
grant select, insert, update, delete on public.batches to service_role;
grant select on public.batch_list to service_role;
revoke execute on function public.batch_counts from public, anon, authenticated;
grant execute on function public.batch_counts to service_role;
