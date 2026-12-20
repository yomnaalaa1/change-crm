-- Phase 8, migration 13: duplicate protection for X Fit people created from the payments log.
-- Their key is their name, so the same payer is never created twice.
alter table public.people add column import_key text;
create unique index people_academy_import_key_key
  on public.people (academy, import_key) where import_key is not null;
