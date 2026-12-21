-- Where a person came from. Everyone already in the system is "imported" (old members).
-- People added from now on are "crm" (new), and only they get the "confirm the new ID" card.

alter table public.people add column source text not null default 'imported';
alter table public.people add constraint people_source_check check (source in ('crm', 'imported'));
-- Existing rows keep "imported". New rows are "crm" unless an import says otherwise.
alter table public.people alter column source set default 'crm';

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
  pe.deleted_at,
  pe.source
from public.people pe
join public.contacts c on c.id = pe.contact_id and c.academy = pe.academy
left join lateral (
  select package_name, start_date, end_date
  from public.memberships ms
  where ms.person_id = pe.id
  order by ms.end_date desc
  limit 1
) m on true;
