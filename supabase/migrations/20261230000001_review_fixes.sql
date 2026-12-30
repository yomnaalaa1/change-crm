-- Code review fixes.
-- 1. next_member_id: ignore absurdly long numbers so one bad ID can never break the suggestion.
-- 2. A payment marks the person's open leads as Paid (and clears their expected money).
-- 3. A second identical payment within 2 minutes is refused (double click on Save).
-- 4. log_call never moves a Paid lead back to another status.

create or replace function public.next_member_id(p_academy text) returns text
language sql
stable
set search_path = ''
as $$
  select case p_academy
    when 'change' then 'cf' || greatest(
      coalesce(max(substring(member_id from '^cf([0-9]{1,9})$')::integer), 0) + 1, 600)
    when 'xfit' then 'x' || (
      coalesce(max(substring(member_id from '^x([0-9]{1,9})$')::integer), 0) + 1)
  end
  from public.used_ids
  where academy = p_academy;
$$;

create function public.mark_leads_paid() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_contact uuid;
  v_name text;
begin
  select contact_id, full_name into v_contact, v_name
  from public.people where id = new.person_id and academy = new.academy;
  if v_contact is null then
    return new;
  end if;

  with changed as (
    update public.leads
    set status = 'Paid', expected_egp = 0, next_follow_up = null, person_id = new.person_id
    where academy = new.academy
      and contact_id = v_contact
      and status <> 'Paid'
      and (
        person_id = new.person_id
        or (person_id is null and lower(trim(name)) = lower(trim(v_name)))
        -- An unnamed lead has its phone as the name; it belongs to the only person on that phone.
        or (person_id is null and name ~ '^[0-9]+$'
            and (select count(*) from public.people where contact_id = v_contact) = 1)
      )
    returning id
  )
  insert into public.timeline_events (academy, lead_id, kind, title, note)
  select new.academy, id, 'lead', 'Paid', 'Became a member' from changed;

  return new;
end;
$$;

create trigger payments_mark_leads_paid after insert on public.payments
  for each row execute function public.mark_leads_paid();

create function public.refuse_duplicate_payment() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.payments p
    where p.person_id = new.person_id
      and p.academy = new.academy
      and p.amount_egp = new.amount_egp
      and p.method = new.method
      and p.created_at > now() - interval '2 minutes'
  ) then
    raise exception 'Duplicate payment: the same payment was just saved';
  end if;
  return new;
end;
$$;

create trigger payments_refuse_duplicate before insert on public.payments
  for each row execute function public.refuse_duplicate_payment();

revoke all on function public.mark_leads_paid() from public, anon, authenticated;
revoke all on function public.refuse_duplicate_payment() from public, anon, authenticated;

create or replace function public.log_call(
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
  v_status text;
  v_note text := nullif(trim(p_note), '');
  v_id uuid;
begin
  select academy, status into v_academy, v_status from public.leads where id = p_lead_id;
  if v_academy is null then
    raise exception 'Lead not found' using errcode = 'P0002';
  end if;

  insert into public.follow_ups (academy, lead_id, result, note, next_date)
  values (v_academy, p_lead_id, p_result, v_note, p_next_date)
  returning id into v_id;

  -- A Paid lead stays Paid: the call is only added to its history.
  if v_status <> 'Paid' then
    update public.leads
    set status = p_result,
        next_follow_up = p_next_date,
        expected_egp = case when p_result in ('Not interested', 'Far') then 0 else expected_egp end
    where id = p_lead_id;
  end if;

  insert into public.timeline_events (academy, lead_id, kind, title, note)
  values (v_academy, p_lead_id, 'call', p_result, v_note);

  return v_id;
end;
$$;
