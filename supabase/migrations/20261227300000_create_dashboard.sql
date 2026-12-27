-- Numbers the dashboard reads in one call each. Days are Indian calendar days.
create function public.lead_daily_counts(p_from timestamptz, p_to timestamptz)
returns table (day date, total bigint)
language sql
stable
set search_path = ''
as $$
  select (l.received_at at time zone 'Asia/Kolkata')::date, count(*)
  from public.leads l
  where l.received_at >= p_from and l.received_at < p_to
  group by 1
  order by 1;
$$;

-- The courses with the most enquiries; leads without a course are left out.
create function public.lead_course_counts(p_from timestamptz, p_limit int)
returns table (course_id uuid, name text, total bigint)
language sql
stable
set search_path = ''
as $$
  select c.id, c.name, count(*)
  from public.leads l
  join public.courses c on c.id = l.course_id
  where l.received_at >= p_from
  group by c.id, c.name
  order by count(*) desc, c.name
  limit p_limit;
$$;

-- The follow-up list reads only the leads that are waiting for one.
create index leads_follow_up on public.leads (follow_up_at desc, id desc)
  where status = 'FOLLOW_UP';

revoke execute on function public.lead_daily_counts, public.lead_course_counts
  from public, anon, authenticated;
grant execute on function public.lead_daily_counts, public.lead_course_counts to service_role;
