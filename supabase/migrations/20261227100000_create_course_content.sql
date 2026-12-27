-- The rest of a course: its details, fees and the content shown on the course page.
create type public.course_category as enum
  ('PRELIMS_MAINS', 'PRELIMS_MAINS_INTERVIEW', 'MAINS_INTERVIEW', 'GS_MODULE', 'OPTIONAL_SUBJECT');
create type public.delivery_mode as enum ('ONLINE', 'OFFLINE', 'HYBRID');
create type public.course_language as enum ('ENGLISH', 'HINGLISH', 'HINDI');
create type public.student_type as enum ('ALL', 'BEGINNERS', 'PROFESSIONALS', 'REPEATERS');
create type public.course_status as enum ('DRAFT', 'UPCOMING', 'PUBLISHED', 'CLOSED');

-- Courses that already exist become drafts.
alter table public.courses
  add column slug text unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  add column category public.course_category,
  add column duration_label text check (char_length(duration_label) <= 60),
  add column language public.course_language,
  add column student_type public.student_type,
  add column target_years smallint[] not null default '{}',
  add column short_description text check (char_length(short_description) <= 160),
  add column long_description text check (char_length(long_description) <= 1200),
  add column thumbnail_asset_id uuid references public.media_assets (id),
  add column brochure_asset_id uuid references public.media_assets (id),
  add column is_fee_tba boolean not null default false,
  add column allow_instalments boolean not null default false,
  add column upclass_checkout_url text check (char_length(upclass_checkout_url) <= 500),
  add column page_title text check (char_length(page_title) <= 160),
  add column status public.course_status not null default 'DRAFT',
  add column is_visible boolean not null default true,
  add column is_featured_home boolean not null default false,
  add column published_at timestamptz,
  add column created_by uuid references public.admin_profiles (id) on delete set null,
  add column updated_by uuid references public.admin_profiles (id) on delete set null;

create index courses_list on public.courses (created_at desc, name, id);
create index courses_status on public.courses (status, created_at desc);
create index courses_target_years on public.courses using gin (target_years);
create index courses_thumbnail on public.courses (thumbnail_asset_id);
create index courses_brochure on public.courses (brochure_asset_id);

-- A course can be offered in more than one mode, each with its own price.
create table public.course_modes (
  course_id uuid not null references public.courses (id) on delete cascade,
  mode public.delivery_mode not null,
  fee_inr numeric(10, 2) check (fee_inr >= 0),
  original_fee_inr numeric(10, 2) check (original_fee_inr >= 0),
  primary key (course_id, mode),
  check (original_fee_inr >= fee_inr)
);
create index course_modes_mode_idx on public.course_modes (mode);

create table public.syllabus_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  topics text check (char_length(topics) <= 1000),
  lecture_count int check (lecture_count >= 0),
  estimated_duration text check (char_length(estimated_duration) <= 60),
  created_at timestamptz not null default clock_timestamp()
);
create index syllabus_modules_course on public.syllabus_modules (course_id, created_at desc);

create table public.preview_lectures (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  video_url text not null check (char_length(video_url) <= 500),
  duration_seconds int check (duration_seconds >= 0),
  topic_tag text check (char_length(topic_tag) <= 60),
  created_at timestamptz not null default clock_timestamp()
);
create index preview_lectures_course on public.preview_lectures (course_id, created_at desc);

create table public.features (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  short_note text check (char_length(short_note) <= 200),
  is_reusable boolean not null default false,
  created_at timestamptz not null default clock_timestamp()
);

create table public.course_features (
  course_id uuid not null references public.courses (id) on delete cascade,
  feature_id uuid not null references public.features (id) on delete cascade,
  created_at timestamptz not null default clock_timestamp(),
  primary key (course_id, feature_id)
);
create index course_features_feature on public.course_features (feature_id);

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null check (char_length(btrim(question)) between 1 and 300),
  answer text not null check (char_length(btrim(answer)) between 1 and 2000),
  is_reusable boolean not null default false,
  created_at timestamptz not null default clock_timestamp()
);

create table public.course_faqs (
  course_id uuid not null references public.courses (id) on delete cascade,
  faq_id uuid not null references public.faqs (id) on delete cascade,
  created_at timestamptz not null default clock_timestamp(),
  primary key (course_id, faq_id)
);
create index course_faqs_faq on public.course_faqs (faq_id);

insert into public.features (title, is_reusable) values
  ('Live classes', true), ('Recorded video lectures', true), ('PDF notes & handouts', true),
  ('Study materials', true), ('Free preview lectures', true), ('Course validity / access', true),
  ('Weekly tests', true), ('Doubt-solving support', true);

-- Counts for the status tabs under the same filters as the list.
create function public.course_counts(
  p_pattern text,
  p_category public.course_category,
  p_mode public.delivery_mode,
  p_year smallint,
  p_language public.course_language,
  p_student public.student_type
)
returns table (status public.course_status, total bigint)
language sql
stable
set search_path = ''
as $$
  select c.status, count(*)
  from public.courses c
  where (p_pattern is null or c.name ilike p_pattern)
    and (p_category is null or c.category = p_category)
    and (p_mode is null or exists (
      select 1 from public.course_modes m where m.course_id = c.id and m.mode = p_mode
    ))
    and (p_year is null or c.target_years @> array[p_year])
    and (p_language is null or c.language = p_language)
    and (p_student is null or c.student_type = p_student)
  group by c.status;
$$;

-- Makes a course's modes and prices match the list, in one step.
create function public.set_course_modes(p_course_id uuid, p_modes jsonb)
returns void
language sql
set search_path = ''
as $$
  delete from public.course_modes where course_id = p_course_id;
  insert into public.course_modes (course_id, mode, fee_inr, original_fee_inr)
  select p_course_id, m.mode, m.fee_inr, m.original_fee_inr
  from jsonb_to_recordset(p_modes)
    as m(mode public.delivery_mode, fee_inr numeric, original_fee_inr numeric);
$$;

-- A new feature written for a course, linked in the same step.
create function public.add_course_feature(
  p_course_id uuid, p_title text, p_short_note text, p_is_reusable boolean
)
returns uuid
language sql
set search_path = ''
as $$
  with feature as (
    insert into public.features (title, short_note, is_reusable)
    values (p_title, p_short_note, p_is_reusable)
    returning id
  )
  insert into public.course_features (course_id, feature_id)
  select p_course_id, id from feature
  returning feature_id;
$$;

create function public.add_course_faq(
  p_course_id uuid, p_question text, p_answer text, p_is_reusable boolean
)
returns uuid
language sql
set search_path = ''
as $$
  with faq as (
    insert into public.faqs (question, answer, is_reusable)
    values (p_question, p_answer, p_is_reusable)
    returning id
  )
  insert into public.course_faqs (course_id, faq_id)
  select p_course_id, id from faq
  returning faq_id;
$$;

-- A draft copy with the same content; items keep their times, so their order stays.
create function public.duplicate_course(p_id uuid, p_admin_id uuid, p_name text, p_slug text)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.courses (
    name, slug, category, duration_label, language, student_type, target_years,
    short_description, long_description, thumbnail_asset_id, brochure_asset_id,
    is_fee_tba, allow_instalments, upclass_checkout_url, page_title, created_by, updated_by
  )
  select p_name, p_slug, category, duration_label, language, student_type, target_years,
    short_description, long_description, thumbnail_asset_id, brochure_asset_id,
    is_fee_tba, allow_instalments, upclass_checkout_url, null, p_admin_id, p_admin_id
  from public.courses where id = p_id
  returning id into v_id;
  if v_id is null then return null; end if;
  insert into public.course_modes (course_id, mode, fee_inr, original_fee_inr)
  select v_id, mode, fee_inr, original_fee_inr from public.course_modes where course_id = p_id;
  insert into public.syllabus_modules
    (course_id, title, topics, lecture_count, estimated_duration, created_at)
  select v_id, title, topics, lecture_count, estimated_duration, created_at
  from public.syllabus_modules where course_id = p_id;
  insert into public.preview_lectures
    (course_id, title, video_url, duration_seconds, topic_tag, created_at)
  select v_id, title, video_url, duration_seconds, topic_tag, created_at
  from public.preview_lectures where course_id = p_id;
  insert into public.course_features (course_id, feature_id, created_at)
  select v_id, feature_id, created_at from public.course_features where course_id = p_id;
  insert into public.course_faqs (course_id, faq_id, created_at)
  select v_id, faq_id, created_at from public.course_faqs where course_id = p_id;
  return v_id;
end;
$$;

-- Course files are in use too, so the clean-up has to check them.
create or replace function public.remove_unused_media(p_ids uuid[])
returns text[]
language plpgsql
set search_path = ''
as $$
declare
  v_paths text[];
begin
  with gone as (
    delete from public.media_assets m
    where m.id = any(p_ids)
      and not exists (
        select 1 from public.banners b
        where b.desktop_asset_id = m.id or b.mobile_asset_id = m.id
      )
      and not exists (select 1 from public.gallery_photos g where g.asset_id = m.id)
      and not exists (
        select 1 from public.courses c
        where c.thumbnail_asset_id = m.id or c.brochure_asset_id = m.id
      )
    returning m.storage_path
  )
  select coalesce(array_agg(storage_path), '{}') into v_paths from gone;
  return v_paths;
end;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('courses', 'courses', true, 10485760, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do nothing;

alter table public.course_modes enable row level security;
alter table public.syllabus_modules enable row level security;
alter table public.preview_lectures enable row level security;
alter table public.features enable row level security;
alter table public.course_features enable row level security;
alter table public.faqs enable row level security;
alter table public.course_faqs enable row level security;
revoke all on public.course_modes, public.syllabus_modules, public.preview_lectures, public.features,
  public.course_features, public.faqs, public.course_faqs from anon, authenticated;
grant select, insert, update, delete on public.course_modes, public.syllabus_modules, public.preview_lectures,
  public.features, public.course_features, public.faqs, public.course_faqs to service_role;

-- Deletes courses with what only they used, in one step.
create function public.delete_courses(p_ids uuid[])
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

revoke execute on function public.course_counts, public.set_course_modes,
  public.add_course_feature, public.add_course_faq, public.duplicate_course,
  public.delete_courses from public, anon, authenticated;
grant execute on function public.course_counts, public.set_course_modes,
  public.add_course_feature, public.add_course_faq, public.duplicate_course,
  public.delete_courses to service_role;
