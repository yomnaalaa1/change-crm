-- Lead capture (import now, WhatsApp webhook later): new source tags, import batches,
-- and one function that adds leads safely. Receive-only: nothing here sends messages.

-- 1. New lead sources.
alter table public.leads drop constraint leads_source_check;
alter table public.leads add constraint leads_source_check
  check (source in ('Meta ad', 'Walk-in', 'Referral', 'Guest/Tour', 'Manual', 'WhatsApp auto', 'Import'));

-- 2. One row per import, so a wrong import is easy to find.
create table public.import_batches (
  id uuid primary key default gen_random_uuid(),
  academy text not null check (academy in ('change', 'xfit')),
  created_count integer not null default 0 check (created_count >= 0),
  skipped_count integer not null default 0 check (skipped_count >= 0),
  created_at timestamptz not null default now()
);
alter table public.import_batches enable row level security;
create policy "owner full access" on public.import_batches for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

alter table public.leads add column import_batch_id uuid references public.import_batches (id);
create index leads_import_batch_idx on public.leads (import_batch_id);

-- 3. Add leads from a list. p_rows is a JSON array of {"name": text, "phone": text}; phones must
-- already be cleaned (20 + 10 digits). For each row it returns what happened:
--   created         a new contact and lead were made
--   existing_lead   the phone already belongs to a lead (skipped)
--   existing_member the phone already belongs to a member (skipped)
--   invalid         the phone is not a valid number (skipped, never guessed)
-- Runs with the caller's rights: the owner (import page) or the server key (webhook, later).
-- When the source is 'WhatsApp auto', an existing lead or member gets a "wrote to us again" note.
create function public.capture_leads(
  p_academy text,
  p_source text,
  p_batch_id uuid,
  p_rows jsonb
) returns table (row_index integer, outcome text, lead_id uuid)
language plpgsql
set search_path = ''
as $$
declare
  r record;
  v_phone text;
  v_name text;
  v_contact uuid;
  v_lead uuid;
  v_person uuid;
begin
  if p_source not in ('WhatsApp auto', 'Import') then
    raise exception 'Source % is not allowed here', p_source using errcode = '22023';
  end if;

  for r in select value, ordinality - 1 as idx from jsonb_array_elements(p_rows) with ordinality loop
    row_index := r.idx;
    lead_id := null;
    v_phone := nullif(trim(r.value ->> 'phone'), '');
    v_name := nullif(trim(r.value ->> 'name'), '');

    if v_phone is null or v_phone !~ '^201[0125][0-9]{8}$' then
      outcome := 'invalid';
      return next;
      continue;
    end if;

    select c.id into v_contact from public.contacts c
    where c.academy = p_academy and c.phone = v_phone and c.phone_valid;

    if v_contact is not null then
      select p.id into v_person from public.people p
      where p.contact_id = v_contact and p.academy = p_academy order by p.created_at limit 1;
      select l.id into v_lead from public.leads l
      where l.contact_id = v_contact and l.academy = p_academy order by l.created_at desc limit 1;

      if v_person is not null or v_lead is not null then
        if p_source = 'WhatsApp auto' then
          insert into public.timeline_events (academy, person_id, lead_id, kind, title)
          values (p_academy, case when v_lead is null then v_person end, v_lead, 'note',
                  'Wrote to us again on WhatsApp');
        end if;
        outcome := case when v_person is not null then 'existing_member' else 'existing_lead' end;
        lead_id := v_lead;
        return next;
        continue;
      end if;
    else
      insert into public.contacts (academy, phone, phone_valid)
      values (p_academy, v_phone, true)
      on conflict (academy, phone) where phone is not null and phone_valid do nothing
      returning id into v_contact;
      if v_contact is null then
        -- Another request added the same phone a moment ago. Treat it as already known.
        outcome := 'existing_lead';
        return next;
        continue;
      end if;
    end if;

    insert into public.leads (academy, contact_id, name, source, import_batch_id)
    values (p_academy, v_contact, coalesce(v_name, v_phone), p_source, p_batch_id)
    returning id into v_lead;

    insert into public.timeline_events (academy, lead_id, kind, title, note)
    values (p_academy, v_lead, 'lead', 'Lead created',
            case p_source when 'Import' then 'Imported' else 'WhatsApp' end);

    outcome := 'created';
    lead_id := v_lead;
    return next;
  end loop;
end;
$$;

revoke all on function public.capture_leads(text, text, uuid, jsonb) from public, anon;
grant execute on function public.capture_leads(text, text, uuid, jsonb) to authenticated, service_role;
