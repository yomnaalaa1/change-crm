-- Phase 3, migration 4: indexes that match the two-column foreign keys (id, academy).
-- Replaces the single-column indexes from migration 1.

drop index public.people_contact_idx;
drop index public.leads_contact_idx;
drop index public.leads_person_idx;
drop index public.leads_package_idx;
drop index public.memberships_person_idx;
drop index public.memberships_package_idx;
drop index public.payments_person_idx;
drop index public.payments_membership_idx;
drop index public.follow_ups_lead_idx;
drop index public.follow_ups_person_idx;
drop index public.timeline_person_idx;
drop index public.timeline_lead_idx;

create index people_contact_fk_idx on public.people (contact_id, academy);
create index leads_contact_fk_idx on public.leads (contact_id, academy);
create index leads_person_fk_idx on public.leads (person_id, academy);
create index leads_package_fk_idx on public.leads (suggested_package_id, academy);
create index memberships_person_fk_idx on public.memberships (person_id, academy);
create index memberships_package_fk_idx on public.memberships (package_id, academy);
create index payments_person_fk_idx on public.payments (person_id, academy);
create index payments_membership_fk_idx on public.payments (membership_id, academy);
create index follow_ups_lead_fk_idx on public.follow_ups (lead_id, academy);
create index follow_ups_person_fk_idx on public.follow_ups (person_id, academy);
-- Timeline lists are shown newest first, so the date comes last.
create index timeline_person_fk_idx on public.timeline_events (person_id, academy, occurred_at);
create index timeline_lead_fk_idx on public.timeline_events (lead_id, academy, occurred_at);
