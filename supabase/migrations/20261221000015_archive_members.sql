-- Soft delete: "Delete" on a member only hides them. Nothing is removed, so the ID is kept
-- (an ID is never reused) and the person can be restored.

alter table public.people add column deleted_at timestamptz;
create index people_deleted_idx on public.people (academy, deleted_at);

-- The list now says who is archived (new column goes last, so the view keeps working).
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
  c.phone_note,
  pe.deleted_at
from public.people pe
join public.contacts c on c.id = pe.contact_id and c.academy = pe.academy
left join lateral (
  select package_name, start_date, end_date
  from public.memberships ms
  where ms.person_id = pe.id
  order by ms.end_date desc
  limit 1
) m on true;
