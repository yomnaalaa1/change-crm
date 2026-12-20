-- Phase 5, migration 6: functions that change several tables at once, so a lead or a call
-- is saved completely or not at all. They run with the caller's rights, so Row Level Security
-- still applies (only the owner can use them).

-- Create a lead. If p_contact_id is given, the lead joins that existing family contact
-- (same phone). Otherwise a new contact is created.
create function public.create_lead(
  p_academy text,
  p_name text,
  p_phone text,
  p_phone_valid boolean,
  p_phone_note text,
  p_source text,
  p_program text,
  p_notes text,
  p_contact_id uuid default null
) returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_contact uuid := p_contact_id;
  v_lead uuid;
begin
  if v_contact is null then
    insert into public.contacts (academy, phone, phone_valid, phone_note)
    values (p_academy, nullif(trim(p_phone), ''), p_phone_valid, nullif(trim(p_phone_note), ''))
    returning id into v_contact;
  end if;

  insert into public.leads (academy, contact_id, name, source, program, notes)
  values (p_academy, v_contact, trim(p_name), p_source, p_program, nullif(trim(p_notes), ''))
  returning id into v_lead;

  insert into public.timeline_events (academy, lead_id, kind, title, note)
  values (p_academy, v_lead, 'lead', 'Lead created', p_source);

  return v_lead;
end;
$$;

-- Log a call: save it, change the lead's status and next call date, add it to the timeline.
-- A closed result (Not interested, Far) also clears the expected money.
create function public.log_call(
  p_lead_id uuid,
  p_result text,
  p_next_date date,
  p_note text
) returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_academy text;
  v_note text := nullif(trim(p_note), '');
  v_id uuid;
begin
  select academy into v_academy from public.leads where id = p_lead_id;
  if v_academy is null then
    raise exception 'Lead not found' using errcode = 'P0002';
  end if;

  insert into public.follow_ups (academy, lead_id, result, note, next_date)
  values (v_academy, p_lead_id, p_result, v_note, p_next_date)
  returning id into v_id;

  update public.leads
  set status = p_result,
      next_follow_up = p_next_date,
      expected_egp = case when p_result in ('Not interested', 'Far') then 0 else expected_egp end
  where id = p_lead_id;

  insert into public.timeline_events (academy, lead_id, kind, title, note)
  values (v_academy, p_lead_id, 'call', p_result, v_note);

  return v_id;
end;
$$;

-- Yomna confirmed a package for a lead. The amount becomes the lead's "expected" money.
create function public.set_lead_package(
  p_lead_id uuid,
  p_package_id uuid,
  p_expected_egp integer
) returns void
language plpgsql
set search_path = ''
as $$
declare
  v_academy text;
  v_package text;
begin
  select academy into v_academy from public.leads where id = p_lead_id;
  if v_academy is null then
    raise exception 'Lead not found' using errcode = 'P0002';
  end if;

  select name into v_package
  from public.packages
  where id = p_package_id and academy = v_academy;
  if v_package is null then
    raise exception 'Package not found for this academy' using errcode = 'P0002';
  end if;

  update public.leads
  set suggested_package_id = p_package_id, expected_egp = p_expected_egp
  where id = p_lead_id;

  insert into public.timeline_events (academy, lead_id, kind, title, note)
  values (v_academy, p_lead_id, 'package', 'Package confirmed',
          v_package || ' · ' || p_expected_egp::text || ' EGP');
end;
$$;

-- How many times each package was bought. Used to suggest "the most bought package".
-- p_program = null means the whole academy (X Fit has no programs).
create function public.package_popularity(p_academy text, p_program text default null)
returns table (package_name text, purchases bigint)
language sql
stable
set search_path = ''
as $$
  select m.package_name, count(*) as purchases
  from public.memberships m
  join public.people p on p.id = m.person_id and p.academy = m.academy
  where m.academy = p_academy
    and (p_program is null or p.program = p_program)
  group by m.package_name
  order by count(*) desc, m.package_name;
$$;

revoke all on function public.create_lead(text, text, text, boolean, text, text, text, text, uuid)
  from public, anon;
revoke all on function public.log_call(uuid, text, date, text) from public, anon;
revoke all on function public.set_lead_package(uuid, uuid, integer) from public, anon;
revoke all on function public.package_popularity(text, text) from public, anon;
grant execute on function public.create_lead(text, text, text, boolean, text, text, text, text, uuid)
  to authenticated;
grant execute on function public.log_call(uuid, text, date, text) to authenticated;
grant execute on function public.set_lead_package(uuid, uuid, integer) to authenticated;
grant execute on function public.package_popularity(text, text) to authenticated;
