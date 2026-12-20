-- Phase 8, migration 10: Gold's IDs.
-- 1. Old Gold's IDs can have 4 or 5 digits (for example 9998 and 10744), so the
--    member_id format allows both. cf and x IDs are unchanged.
-- 2. A member can have both a cf number and a Gold's ID, so the Gold's ID gets its own column.
--    The CRM never writes to Gold's. This is only a record of what Gold's already has.

alter table public.people drop constraint people_member_id_format;
alter table public.people add constraint people_member_id_format check (
  member_id is null
  or (academy = 'change' and member_id ~ '^(cf[0-9]+|[0-9]{4,5})$')
  or (academy = 'xfit' and member_id ~ '^x[0-9]+$')
);

alter table public.people add column golds_id text;
alter table public.people add constraint people_golds_id_format check (
  golds_id is null or (academy = 'change' and golds_id ~ '^[0-9]{4,5}$')
);
create unique index people_academy_golds_id_key
  on public.people (academy, golds_id) where golds_id is not null;

-- Show the Gold's ID in the members list (new column goes last, so the view keeps working).
create or replace view public.member_overview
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
  m.end_date,
  pe.golds_id,
  c.phone_note
from public.people pe
join public.contacts c on c.id = pe.contact_id and c.academy = pe.academy
left join lateral (
  select package_name, start_date, end_date
  from public.memberships ms
  where ms.person_id = pe.id
  order by ms.end_date desc
  limit 1
) m on true;
