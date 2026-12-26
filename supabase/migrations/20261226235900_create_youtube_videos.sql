-- Homepage videos. Only the link and what the admin chooses are kept; the thumbnail, length
-- and channel are read from YouTube when shown.
create table public.youtube_videos (
  id uuid primary key default gen_random_uuid(),
  youtube_video_id text not null unique check (youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'),
  youtube_url text not null check (char_length(youtube_url) <= 500),
  title text not null check (char_length(btrim(title)) between 1 and 100),
  is_visible boolean not null default true,
  created_by uuid references public.admin_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger youtube_videos_set_updated_at before update on public.youtube_videos
for each row execute function public.set_updated_at();

create index youtube_videos_list on public.youtube_videos (created_at desc, id desc);
create index youtube_videos_title_trgm on public.youtube_videos
using gin (title extensions.gin_trgm_ops);
create index youtube_videos_created_by on public.youtube_videos (created_by);

alter table public.youtube_videos enable row level security;
revoke all on public.youtube_videos from anon, authenticated;
grant select, insert, update, delete on public.youtube_videos to service_role;
