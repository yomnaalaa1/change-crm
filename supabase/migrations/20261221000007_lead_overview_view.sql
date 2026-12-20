-- Phase 5, migration 7: one row per lead with its phone and suggested package.
-- security_invoker = true: the view uses the caller's rights, so Row Level Security still
-- applies and only the owner can read it.
create view public.lead_overview
with (security_invoker = true) as
select
  l.id,
  l.academy,
  l.name,
  l.status,
  l.source,
  l.program,
  l.expected_egp,
  l.next_follow_up,
  l.notes,
  l.created_at,
  l.person_id,
  c.id as contact_id,
  c.phone,
  c.phone_valid,
  p.id as package_id,
  p.name as package_name,
  p.price_egp as package_price_egp
from public.leads l
join public.contacts c on c.id = l.contact_id and c.academy = l.academy
left join public.packages p on p.id = l.suggested_package_id and p.academy = l.academy;

revoke all on public.lead_overview from anon;
grant select on public.lead_overview to authenticated;
