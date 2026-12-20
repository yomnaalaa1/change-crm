-- Phase 8, migration 12: duplicate protection for the leads import.
-- Each imported lead gets a key (its phone, or tab + name + phone when the phone is bad).
-- The unique index means running the import twice cannot create a lead twice.
alter table public.leads add column import_key text;
create unique index leads_academy_import_key_key
  on public.leads (academy, import_key) where import_key is not null;
