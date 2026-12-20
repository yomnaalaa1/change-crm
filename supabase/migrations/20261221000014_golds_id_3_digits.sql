-- Phase 8, migration 14: two old Gold's IDs have 3 digits (674 and 828). Yomna confirmed they are fine.
alter table public.people drop constraint people_member_id_format;
alter table public.people add constraint people_member_id_format check (
  member_id is null
  or (academy = 'change' and member_id ~ '^(cf[0-9]+|[0-9]{3,5})$')
  or (academy = 'xfit' and member_id ~ '^x[0-9]+$')
);

alter table public.people drop constraint people_golds_id_format;
alter table public.people add constraint people_golds_id_format check (
  golds_id is null or (academy = 'change' and golds_id ~ '^[0-9]{3,5}$')
);
