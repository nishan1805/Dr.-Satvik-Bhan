-- Deletes courses with what only they used, in one step.
create function public.delete_courses(p_ids uuid[])
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_assets uuid[];
  v_removed int;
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

revoke execute on function public.delete_courses from public, anon, authenticated;
grant execute on function public.delete_courses to service_role;
