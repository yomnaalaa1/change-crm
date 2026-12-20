-- Phase 3, migration 2: business rules in the database, and Row Level Security.

-- Keep updated_at fresh.
create function public.set_updated_at() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger contacts_set_updated_at before update on public.contacts
  for each row execute function public.set_updated_at();
create trigger packages_set_updated_at before update on public.packages
  for each row execute function public.set_updated_at();
create trigger people_set_updated_at before update on public.people
  for each row execute function public.set_updated_at();
create trigger leads_set_updated_at before update on public.leads
  for each row execute function public.set_updated_at();
create trigger memberships_set_updated_at before update on public.memberships
  for each row execute function public.set_updated_at();
create trigger targets_set_updated_at before update on public.targets
  for each row execute function public.set_updated_at();

-- Never reuse an ID: every ID that was ever given to a person is remembered in used_ids.
create function public.register_member_id() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  previous_owner uuid;
begin
  if new.member_id is null then
    return new;
  end if;

  select person_id into previous_owner
  from public.used_ids
  where academy = new.academy and member_id = new.member_id;

  if previous_owner is null then
    insert into public.used_ids (academy, member_id, person_id)
    values (new.academy, new.member_id, new.id);
  elsif previous_owner <> new.id then
    raise exception 'ID % was already used by someone else and can never be reused', new.member_id
      using errcode = '23505';
  end if;

  return new;
end;
$$;

create trigger people_register_member_id
  before insert or update of member_id on public.people
  for each row execute function public.register_member_id();

-- The next ID to SUGGEST (Yomna must confirm it). Same rule as src/lib/ids.ts:
-- Change: highest cf number + 1, never below cf600. X Fit: highest x number + 1, starting at x1.
-- Gold's 10xxx IDs are ignored.
create function public.next_member_id(p_academy text) returns text
language sql
stable
set search_path = ''
as $$
  select case p_academy
    when 'change' then 'cf' || greatest(
      coalesce(max(substring(member_id from '^cf([0-9]+)$')::integer), 0) + 1, 600)
    when 'xfit' then 'x' || (
      coalesce(max(substring(member_id from '^x([0-9]+)$')::integer), 0) + 1)
  end
  from public.used_ids
  where academy = p_academy;
$$;

-- Who is the owner? Only the one user listed in app_owner.
create function public.is_owner() returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.app_owner where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;
revoke all on function public.next_member_id(text) from public, anon;
grant execute on function public.next_member_id(text) to authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.register_member_id() from public, anon, authenticated;

-- Row Level Security on EVERY table. Nobody is let in unless they are the owner.
revoke all on all tables in schema public from anon;

alter table public.app_owner enable row level security;
create policy "owner can see own row" on public.app_owner
  for select to authenticated
  using (user_id = (select auth.uid()));

alter table public.used_ids enable row level security;
-- used_ids can be read and added to, never changed or deleted.
create policy "owner can read used ids" on public.used_ids
  for select to authenticated
  using ((select public.is_owner()));
create policy "owner can add used ids" on public.used_ids
  for insert to authenticated
  with check ((select public.is_owner()));

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'contacts', 'packages', 'people', 'leads', 'memberships',
    'payments', 'follow_ups', 'timeline_events', 'targets', 'sync_log'
  ]
  loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format(
      'create policy "owner full access" on public.%I for all to authenticated '
      || 'using ((select public.is_owner())) with check ((select public.is_owner()))',
      table_name
    );
  end loop;
end;
$$;
