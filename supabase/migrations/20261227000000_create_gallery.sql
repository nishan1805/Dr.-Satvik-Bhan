-- Gallery photos. The files are rows of `media_assets` in the `gallery` bucket.
create table public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null unique references public.media_assets (id),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  alt_text text not null check (char_length(btrim(alt_text)) between 1 and 200),
  is_visible boolean not null default true,
  created_by uuid references public.admin_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger gallery_photos_set_updated_at before update on public.gallery_photos
for each row execute function public.set_updated_at();

create index gallery_photos_list on public.gallery_photos (created_at desc, title, id);
create index gallery_photos_title_trgm on public.gallery_photos
using gin (title extensions.gin_trgm_ops);
create index gallery_photos_created_by on public.gallery_photos (created_by);

-- Gallery files are in use too, so the clean-up has to check them.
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
    returning m.storage_path
  )
  select coalesce(array_agg(storage_path), '{}') into v_paths from gone;
  return v_paths;
end;
$$;

-- Records a batch of uploaded files and their photos, all or nothing.
create function public.add_gallery_photos(p_photos jsonb, p_is_visible boolean, p_admin_id uuid)
returns void
language sql
set search_path = ''
as $$
  with input as (
    select gen_random_uuid() as asset_id, p.*
    from jsonb_to_recordset(p_photos) as p(
      storage_path text, file_name text, mime_type text, size_bytes int, title text, alt_text text
    )
  ),
  assets as (
    insert into public.media_assets (
      id, bucket, storage_path, file_name, mime_type, size_bytes, uploaded_by
    )
    select asset_id, 'gallery', storage_path, file_name, mime_type, size_bytes, p_admin_id
    from input
  )
  insert into public.gallery_photos (asset_id, title, alt_text, is_visible, created_by)
  select asset_id, title, alt_text, p_is_visible, p_admin_id from input;
$$;

-- Removes a photo and returns the storage paths that nothing uses any more.
create function public.delete_gallery_photo(p_id uuid)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_asset uuid;
begin
  delete from public.gallery_photos where id = p_id returning asset_id into v_asset;
  if v_asset is null then
    return null;
  end if;
  return to_jsonb(public.remove_unused_media(array[v_asset]));
end;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gallery', 'gallery', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

alter table public.gallery_photos enable row level security;
revoke all on public.gallery_photos from anon, authenticated;
grant select, insert, update, delete on public.gallery_photos to service_role;

revoke execute on function public.add_gallery_photos, public.delete_gallery_photo
  from public, anon, authenticated;
grant execute on function public.add_gallery_photos, public.delete_gallery_photo to service_role;
