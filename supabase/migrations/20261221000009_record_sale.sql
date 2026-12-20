-- Phase 7, migration 9: record a sale (renewal or first package) in one step:
-- the new membership, the payment, the history line, and the old memberships marked renewed.
-- Runs with the caller's rights, so Row Level Security applies (owner only).
create function public.record_sale(
  p_person_id uuid,
  p_package_id uuid,
  p_start date,
  p_end date,
  p_amount_egp integer,
  p_method text,
  p_receipt_no text default null
) returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_academy text;
  v_package text;
  v_membership uuid;
begin
  select academy into v_academy from public.people where id = p_person_id;
  if v_academy is null then
    raise exception 'Person not found' using errcode = 'P0002';
  end if;

  select name into v_package
  from public.packages where id = p_package_id and academy = v_academy;
  if v_package is null then
    raise exception 'Package not found in this academy' using errcode = 'P0002';
  end if;

  -- Older memberships of this person are now renewed.
  update public.memberships
  set status = 'renewed'
  where person_id = p_person_id and end_date < p_end;

  insert into public.memberships (academy, person_id, package_id, package_name, start_date, end_date)
  values (v_academy, p_person_id, p_package_id, v_package, p_start, p_end)
  returning id into v_membership;

  insert into public.payments (academy, person_id, membership_id, amount_egp, method, receipt_no)
  values (v_academy, p_person_id, v_membership, p_amount_egp, p_method, nullif(trim(p_receipt_no), ''));

  insert into public.timeline_events (academy, person_id, kind, title, note)
  values (v_academy, p_person_id, 'payment', 'Paid ' || p_amount_egp || ' EGP', v_package);

  return v_membership;
end;
$$;

revoke all on function public.record_sale(uuid, uuid, date, date, integer, text, text) from public, anon;
grant execute on function public.record_sale(uuid, uuid, date, date, integer, text, text) to authenticated;
