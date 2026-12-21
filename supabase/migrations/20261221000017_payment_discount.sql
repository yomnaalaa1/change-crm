-- Discounts: a payment remembers the list price and how much was taken off.
-- Old payments keep list_price_egp = null and discount_egp = 0 (no discount known).
alter table public.payments
  add column list_price_egp integer check (list_price_egp is null or list_price_egp >= 0),
  add column discount_egp integer not null default 0 check (discount_egp >= 0);

-- record_sale: now also stores the list price and the discount (worked out by the server).
drop function public.record_sale(uuid, uuid, date, date, integer, text, text);

create function public.record_sale(
  p_person_id uuid,
  p_package_id uuid,
  p_start date,
  p_end date,
  p_amount_egp integer,
  p_method text,
  p_receipt_no text default null,
  p_list_price_egp integer default null,
  p_discount_egp integer default 0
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

  insert into public.payments
    (academy, person_id, membership_id, amount_egp, method, receipt_no, list_price_egp, discount_egp)
  values
    (v_academy, p_person_id, v_membership, p_amount_egp, p_method, nullif(trim(p_receipt_no), ''),
     p_list_price_egp, coalesce(p_discount_egp, 0));

  insert into public.timeline_events (academy, person_id, kind, title, note)
  values (
    v_academy, p_person_id, 'payment',
    'Paid ' || p_amount_egp || ' EGP'
      || case when coalesce(p_discount_egp, 0) > 0 and coalesce(p_list_price_egp, 0) > 0
           then ' (' || round(p_discount_egp * 100.0 / p_list_price_egp, 1)::text || '% off)'
           else '' end,
    v_package
  );

  return v_membership;
end;
$$;

revoke all on function public.record_sale(uuid, uuid, date, date, integer, text, text, integer, integer) from public, anon;
grant execute on function public.record_sale(uuid, uuid, date, date, integer, text, text, integer, integer) to authenticated;

-- create_member: when a package and an amount are given, the payment is saved with the membership.
drop function public.create_member(text, text, text, boolean, text, text, text, uuid, uuid, date, date);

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
  p_end date default null,
  p_amount_egp integer default null,
  p_method text default null,
  p_receipt_no text default null,
  p_list_price_egp integer default null,
  p_discount_egp integer default 0
) returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_contact uuid := p_contact_id;
  v_person uuid;
  v_package text;
  v_membership uuid;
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
    values (p_academy, v_person, p_package_id, v_package, p_start, p_end)
    returning id into v_membership;

    if p_amount_egp is not null then
      insert into public.payments
        (academy, person_id, membership_id, amount_egp, method, receipt_no, list_price_egp, discount_egp)
      values
        (p_academy, v_person, v_membership, p_amount_egp, p_method, nullif(trim(p_receipt_no), ''),
         p_list_price_egp, coalesce(p_discount_egp, 0));

      insert into public.timeline_events (academy, person_id, kind, title, note)
      values (
        p_academy, v_person, 'payment',
        'Paid ' || p_amount_egp || ' EGP'
          || case when coalesce(p_discount_egp, 0) > 0 and coalesce(p_list_price_egp, 0) > 0
               then ' (' || round(p_discount_egp * 100.0 / p_list_price_egp, 1)::text || '% off)'
               else '' end,
        v_package
      );
    end if;
  end if;

  insert into public.timeline_events (academy, person_id, kind, title, note)
  values (p_academy, v_person, 'member', 'Member added', p_member_id);

  return v_person;
end;
$$;

revoke all on function public.create_member(text, text, text, boolean, text, text, text, uuid, uuid, date, date, integer, text, text, integer, integer) from public, anon;
grant execute on function public.create_member(text, text, text, boolean, text, text, text, uuid, uuid, date, date, integer, text, text, integer, integer) to authenticated;
