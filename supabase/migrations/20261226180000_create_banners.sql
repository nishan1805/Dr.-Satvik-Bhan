-- Banners and the uploaded files they show. `media_assets` is shared with later modules.
create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  bucket text not null,
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  size_bytes int not null check (size_bytes > 0),
  width_px int,
  height_px int,
  uploaded_by uuid references public.admin_profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create type public.banner_placement as enum ('HERO', 'PROMO', 'POPUP');

create table public.banners (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 160),
  placement public.banner_placement not null default 'HERO',
  desktop_asset_id uuid references public.media_assets (id),
  mobile_asset_id uuid references public.media_assets (id),
  redirect_url text check (char_length(redirect_url) <= 500),
  starts_on date,
  ends_on date check (ends_on >= starts_on),
  is_active boolean not null default true,
  is_draft boolean not null default false,
  created_by uuid references public.admin_profiles (id) on delete set null,
  updated_by uuid references public.admin_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint banners_images_unless_draft
    check (is_draft or (desktop_asset_id is not null and mobile_asset_id is not null))
);

-- Only one home page (Hero) banner may be live on any date; both ends are included.
alter table public.banners add constraint banners_one_live_hero
  exclude using gist (daterange(starts_on, ends_on, '[]') with &&)
  where (placement = 'HERO' and is_active and not is_draft);

create trigger banners_set_updated_at before update on public.banners
for each row execute function public.set_updated_at();

create index banners_list on public.banners (created_at desc, id desc);
create index banners_placement on public.banners (placement, created_at desc);
create index banners_desktop_asset on public.banners (desktop_asset_id);
create index banners_mobile_asset on public.banners (mobile_asset_id);
create index banners_updated_by on public.banners (updated_by);
create index banners_name_trgm on public.banners using gin (name extensions.gin_trgm_ops);
create index banners_url_trgm on public.banners using gin (redirect_url extensions.gin_trgm_ops);
create index media_assets_uploaded_by on public.media_assets (uploaded_by);

-- Deletes the given files' rows if nothing shows them any more, and returns their storage paths.
-- A module that starts using `media_assets` must add its table to the check.
create function public.remove_unused_media(p_ids uuid[])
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
    returning m.storage_path
  )
  select coalesce(array_agg(storage_path), '{}') into v_paths from gone;
  return v_paths;
end;
$$;

-- Creates or changes a banner and pauses the Hero banners it replaces, all or nothing.
create function public.save_banner(
  p_id uuid,
  p_banner jsonb,
  p_admin_id uuid,
  p_pause_ids uuid[],
  p_today date
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_new public.banners := jsonb_populate_record(null::public.banners, p_banner);
  v_old public.banners;
  v_id uuid := p_id;
begin
  if p_id is not null then
    select * into v_old from public.banners where id = p_id for update;
    if not found then
      return null;
    end if;
  end if;
  -- Ended Hero banners already show as Inactive; switching them off frees their dates.
  if v_new.placement = 'HERO' and v_new.is_active and not v_new.is_draft then
    update public.banners set is_active = false
    where placement = 'HERO' and is_active and not is_draft
      and ends_on < p_today and id is distinct from p_id;
  end if;
  update public.banners set is_active = false, updated_by = p_admin_id
  where id = any(p_pause_ids);
  if p_id is null then
    insert into public.banners (
      name, placement, desktop_asset_id, mobile_asset_id, redirect_url,
      starts_on, ends_on, is_active, is_draft, created_by, updated_by
    ) values (
      v_new.name, v_new.placement, v_new.desktop_asset_id, v_new.mobile_asset_id,
      v_new.redirect_url, v_new.starts_on, v_new.ends_on, v_new.is_active, v_new.is_draft,
      p_admin_id, p_admin_id
    ) returning id into v_id;
  else
    update public.banners set
      name = v_new.name, placement = v_new.placement,
      desktop_asset_id = v_new.desktop_asset_id, mobile_asset_id = v_new.mobile_asset_id,
      redirect_url = v_new.redirect_url, starts_on = v_new.starts_on, ends_on = v_new.ends_on,
      is_active = v_new.is_active, is_draft = v_new.is_draft, updated_by = p_admin_id
    where id = p_id;
  end if;
  return jsonb_build_object(
    'id', v_id,
    'removed_paths',
    public.remove_unused_media(array[v_old.desktop_asset_id, v_old.mobile_asset_id])
  );
end;
$$;

create function public.delete_banners(p_ids uuid[])
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_assets uuid[];
  v_removed int;
begin
  select array_agg(asset) into v_assets
  from public.banners b, unnest(array[b.desktop_asset_id, b.mobile_asset_id]) as asset
  where b.id = any(p_ids);
  delete from public.banners where id = any(p_ids);
  get diagnostics v_removed = row_count;
  return jsonb_build_object(
    'removed', v_removed,
    'removed_paths', public.remove_unused_media(v_assets)
  );
end;
$$;

-- Counts for the tabs and the list in one query. Its search must match the list query.
create function public.banner_counts(p_pattern text, p_today date)
returns table (placement public.banner_placement, status text, total bigint)
language sql
stable
set search_path = ''
as $$
  select b.placement,
    case
      when b.is_draft then 'DRAFT'
      when not b.is_active or b.ends_on < p_today then 'INACTIVE'
      when b.starts_on > p_today then 'SCHEDULED'
      else 'ACTIVE'
    end,
    count(*)
  from public.banners b
  where p_pattern is null or b.name ilike p_pattern or b.redirect_url ilike p_pattern
  group by 1, 2;
$$;

-- Images are public so the website can show them; only the server uploads.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('banners', 'banners', true, 1048576, array['image/jpeg', 'image/png'])
on conflict (id) do nothing;

alter table public.media_assets enable row level security;
alter table public.banners enable row level security;
revoke all on public.media_assets, public.banners from anon, authenticated;
grant select, insert, update, delete on public.media_assets, public.banners to service_role;

revoke execute on function public.remove_unused_media, public.save_banner,
  public.delete_banners, public.banner_counts from public, anon, authenticated;
grant execute on function public.remove_unused_media, public.save_banner,
  public.delete_banners, public.banner_counts to service_role;
