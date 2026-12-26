-- Sample courses and leads for trying the admin panel. Every person and number is made up.
-- Does nothing when the database already has courses.
do $$
begin
  if exists (select 1 from public.courses) then
    return;
  end if;

  insert into public.courses (name) values
    ('C2CA'), ('Prelims120'), ('Current Affairs (CAs)'), ('Mapping'), ('GS-2 Module'),
    ('GS-1 Module'), ('GS-3 Module'), ('Essay Writing'), ('Ethics (GS-4)'),
    ('Answer Writing Practice'), ('CSAT'), ('Interview Guidance');

  insert into public.leads
    (full_name, phone, email, course_id, course_interest_label, target_year, message, status, received_at)
  select
    seed.full_name, seed.phone, seed.email, c.id, c.name, seed.target_year, seed.message,
    seed.status::public.lead_status, now() - seed.age
  from (values
    ('Priya Verma', '+919000000001', 'priya@example.com', 'C2CA', 2027,
      'I want to know the batch timings and fee details.', 'NEW', interval '1 hour'),
    ('Aarav Kapoor', '+919000000002', null, 'GS-2 Module', 2027, null, 'NEW', interval '2 hours'),
    ('Sneha Mehta', '+919000000003', 'sneha@example.com', 'Prelims120', 2028, null, 'CALLED',
      interval '3 hours'),
    ('Rohan Desai', '+919000000004', null, 'Current Affairs (CAs)', 2027,
      'Please call after 6 PM.', 'FOLLOW_UP', interval '5 hours'),
    ('Nisha Iyer', '+919000000005', null, 'Mapping', null, null, 'NEW', interval '1 day'),
    ('Vikram Khanna', '+919000000006', null, 'C2CA', 2027, null, 'CALLED', interval '26 hours'),
    ('Arjun Singh', '+919000000007', null, 'GS-2 Module', 2028, null, 'NOT_INTERESTED',
      interval '27 hours'),
    ('Fatima Ali', '+919000000008', null, 'Prelims120', 2027, null, 'FOLLOW_UP', interval '30 hours'),
    ('Kabir Nair', '+919000000009', null, 'Essay Writing', 2027, null, 'NEW', interval '3 days'),
    ('Meera Joshi', '+919000000010', null, 'CSAT', 2028, null, 'CALLED', interval '5 days'),
    ('Dev Malhotra', '+919000000011', null, 'Ethics (GS-4)', 2027, null, 'NEW', interval '12 days'),
    ('Isha Rao', '+919000000012', null, 'C2CA', 2027, null, 'NEW', interval '40 days')
  ) as seed (full_name, phone, email, course, target_year, message, status, age)
  join public.courses c on c.name = seed.course;
end;
$$;
