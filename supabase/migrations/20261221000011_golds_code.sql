-- Phase 8, migration 11: duplicate protection for the import.
-- Every Gold's export row has a unique Gold's Code. Storing it, with a unique index,
-- means the same person can never be imported twice, even if the import runs again.
alter table public.people add column golds_code text;
create unique index people_academy_golds_code_key
  on public.people (academy, golds_code) where golds_code is not null;
