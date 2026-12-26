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
  add column mode public.delivery_mode,
  add column duration_label text check (char_length(duration_label) <= 60),
  add column language public.course_language,
  add column student_type public.student_type,
  add column target_years smallint[] not null default '{}',
  add column short_description text check (char_length(short_description) <= 160),
  add column long_description text check (char_length(long_description) <= 1200),
  add column thumbnail_asset_id uuid references public.media_assets (id),
  add column brochure_asset_id uuid references public.media_assets (id),
  add column fee_inr numeric(10, 2) check (fee_inr >= 0),
  add column original_fee_inr numeric(10, 2) check (original_fee_inr >= 0),
  add column is_fee_tba boolean not null default false,
  add column allow_instalments boolean not null default false,
  add column upclass_checkout_url text check (char_length(upclass_checkout_url) <= 500),
  add column page_title text check (char_length(page_title) <= 160),
  add column status public.course_status not null default 'DRAFT',
  add column is_visible boolean not null default true,
  add column is_featured_home boolean not null default false,
  add column published_at timestamptz,
  add column created_by uuid references public.admin_profiles (id) on delete set null,
  add column updated_by uuid references public.admin_profiles (id) on delete set null,
  add constraint courses_original_not_below_fee check (original_fee_inr >= fee_inr);

create index courses_list on public.courses (created_at desc, name, id);
create index courses_status on public.courses (status, created_at desc);
create index courses_target_years on public.courses using gin (target_years);
create index courses_thumbnail on public.courses (thumbnail_asset_id);
create index courses_brochure on public.courses (brochure_asset_id);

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
    and (p_mode is null or c.mode = p_mode)
    and (p_year is null or c.target_years @> array[p_year])
    and (p_language is null or c.language = p_language)
    and (p_student is null or c.student_type = p_student)
  group by c.status;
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
    name, slug, category, mode, duration_label, language, student_type, target_years,
    short_description, long_description, thumbnail_asset_id, brochure_asset_id, fee_inr,
    original_fee_inr, is_fee_tba, allow_instalments, upclass_checkout_url, page_title,
    created_by, updated_by
  )
  select p_name, p_slug, category, mode, duration_label, language, student_type, target_years,
    short_description, long_description, thumbnail_asset_id, brochure_asset_id, fee_inr,
    original_fee_inr, is_fee_tba, allow_instalments, upclass_checkout_url, null,
    p_admin_id, p_admin_id
  from public.courses where id = p_id
  returning id into v_id;
  if v_id is null then
    return null;
  end if;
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

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('courses', 'courses', true, 10485760,
  array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do nothing;

alter table public.syllabus_modules enable row level security;
alter table public.preview_lectures enable row level security;
alter table public.features enable row level security;
alter table public.course_features enable row level security;
alter table public.faqs enable row level security;
alter table public.course_faqs enable row level security;
revoke all on public.syllabus_modules, public.preview_lectures, public.features,
  public.course_features, public.faqs, public.course_faqs from anon, authenticated;
grant select, insert, update, delete on public.syllabus_modules, public.preview_lectures,
  public.features, public.course_features, public.faqs, public.course_faqs to service_role;

revoke execute on function public.course_counts, public.add_course_feature,
  public.add_course_faq, public.duplicate_course from public, anon, authenticated;
grant execute on function public.course_counts, public.add_course_feature,
  public.add_course_faq, public.duplicate_course to service_role;
