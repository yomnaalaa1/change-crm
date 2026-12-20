-- Phase 6, migration 8: members. One view for the list, one function to add a member.
-- Both run with the caller's rights, so Row Level Security still applies (owner only).

-- One row per person with their latest membership (the one that ends last).
create view public.member_overview
with (security_invoker = true) as
select
  pe.id,
  pe.academy,
  pe.full_name as name,
  pe.member_id,
  pe.program,
  pe.notes,
  pe.created_at,
  c.id as contact_id,
  c.phone,
  c.phone_valid,
  m.package_name,
  m.start_date,
  m.end_date
from public.people pe
join public.contacts c on c.id = pe.contact_id and c.academy = pe.academy
left join lateral (
  select package_name, start_date, end_date
  from public.memberships ms
  where ms.person_id = pe.id
  order by ms.end_date desc
  limit 1
) m on true;

revoke all on public.member_overview from anon;
grant select on public.member_overview to authenticated;

-- Add a member. The ID must be the one Yomna confirmed (the app checks it is still the
-- suggested one). If p_contact_id is given the person joins that family phone.
-- A package and dates are optional; when given, the first membership is created too.
create function public.create_member(
  p_academy text,
  p_name text,
  p_phone text,
  p_phone_valid boolean,
  p_phone_note text,
  p_program text,
  p_member_id text,
  p_contact_id uuid default null,
  p_package_id uuid default null,
  p_start date default null,
  p_end date default null
) returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_contact uuid := p_contact_id;
  v_person uuid;
  v_package text;
begin
  if v_contact is null then
    insert into public.contacts (academy, phone, phone_valid, phone_note)
    values (p_academy, nullif(trim(p_phone), ''), p_phone_valid, nullif(trim(p_phone_note), ''))
    returning id into v_contact;
  end if;

  insert into public.people (academy, contact_id, full_name, member_id, program)
  values (p_academy, v_contact, trim(p_name), p_member_id, p_program)
  returning id into v_person;

  if p_package_id is not null then
    select name into v_package
    from public.packages where id = p_package_id and academy = p_academy;
    if v_package is null then
      raise exception 'Package not found in this academy' using errcode = 'P0002';
    end if;
    insert into public.memberships (academy, person_id, package_id, package_name, start_date, end_date)
    values (p_academy, v_person, p_package_id, v_package, p_start, p_end);
  end if;

  insert into public.timeline_events (academy, person_id, kind, title, note)
  values (p_academy, v_person, 'member', 'Member added', p_member_id);

  return v_person;
end;
$$;

revoke all on function public.create_member(text, text, text, boolean, text, text, text, uuid, uuid, date, date) from public, anon;
grant execute on function public.create_member(text, text, text, boolean, text, text, text, uuid, uuid, date, date) to authenticated;
