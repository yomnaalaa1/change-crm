-- Database rule tests (Phase 3).
-- Run the WHOLE file in one go (Supabase SQL editor, or `supabase db query`).
-- It changes things inside a transaction and rolls everything back at the end.
-- If a rule is broken, it stops with "TEST FAILED (...)". If all is well, the last line says so.

begin;

create function pg_temp.expect_error(stmt text, expected_state text, label text) returns void
language plpgsql as $$
declare
  failed boolean := false;
begin
  begin
    execute stmt;
  exception when others then
    if sqlstate <> expected_state then
      raise exception 'TEST FAILED (%): expected error % but got % (%)',
        label, expected_state, sqlstate, sqlerrm;
    end if;
    failed := true;
  end;
  if not failed then
    raise exception 'TEST FAILED (%): expected error % but the statement worked', label, expected_state;
  end if;
end;
$$;

create function pg_temp.expect_equal(actual text, expected text, label text) returns void
language plpgsql as $$
begin
  if actual is distinct from expected then
    raise exception 'TEST FAILED (%): expected "%" but got "%"', label, expected, actual;
  end if;
end;
$$;

-- ---------------------------------------------------------------- packages
select pg_temp.expect_equal((select count(*) from public.packages where academy = 'change')::text, '12', 'Change has 12 packages');
select pg_temp.expect_equal((select count(*) from public.packages where academy = 'xfit')::text, '18', 'X Fit has 18 packages');
select pg_temp.expect_equal((select price_egp::text from public.packages where academy = 'change' and name = '6 months'), '12000', 'Change 6 months price');
select pg_temp.expect_equal((select price_egp::text from public.packages where academy = 'xfit' and name = 'Unlimited'), '3700', 'X Fit Unlimited price');
select pg_temp.expect_equal((select count(*) from public.packages where academy = 'change' and not sold)::text, '3', 'Change has 3 old packages');
select pg_temp.expect_error($$insert into public.packages (academy, name, price_egp, duration) values ('change', 'Bad', 100, '1.5 weeks')$$, '23514', 'duration 1.5 weeks is not allowed');
select pg_temp.expect_error($$insert into public.packages (academy, name, price_egp) values ('change', 'Free?', -5)$$, '23514', 'negative price');
select pg_temp.expect_error($$insert into public.packages (academy, name, price_egp) values ('change', '6 months', 1)$$, '23505', 'package name unique per academy');

-- ---------------------------------------------------------------- contacts and phones
insert into public.contacts (id, academy, phone) values
  ('00000000-0000-0000-0000-0000000000c1', 'change', '201015336450'),
  ('00000000-0000-0000-0000-0000000000c2', 'xfit', '201015336450');
select pg_temp.expect_error($$insert into public.contacts (academy, phone) values ('change', '201015336450')$$, '23505', 'same phone twice in one academy');
select pg_temp.expect_error($$insert into public.contacts (academy, phone) values ('change', '12345')$$, '23514', 'valid phone must be 20 + 10 digits');
select pg_temp.expect_error($$insert into public.contacts (academy, phone) values ('change', '01015336450')$$, '23514', 'phone with leading 0 is refused');
insert into public.contacts (academy, phone, phone_valid, phone_note) values ('change', '13369787644', false, 'foreign number');
insert into public.contacts (academy, phone_valid) values ('change', false), ('change', false);

-- ---------------------------------------------------------------- people and IDs
select pg_temp.expect_equal((select public.next_member_id('change')), 'cf600', 'first Change ID is cf600');
select pg_temp.expect_equal((select public.next_member_id('xfit')), 'x1', 'first X Fit ID is x1');

-- Two siblings share one phone (one contact) and have separate IDs.
insert into public.people (id, academy, contact_id, full_name, member_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'change', '00000000-0000-0000-0000-0000000000c1', 'Sibling A', 'cf599'),
  ('00000000-0000-0000-0000-0000000000a2', 'change', '00000000-0000-0000-0000-0000000000c1', 'Sibling B', '10618');
select pg_temp.expect_equal((select public.next_member_id('change')), 'cf600', 'next Change ID after cf599 and a Gold 10xxx ID');

insert into public.people (id, academy, contact_id, full_name, member_id) values
  ('00000000-0000-0000-0000-0000000000a3', 'change', '00000000-0000-0000-0000-0000000000c1', 'New member', 'cf600');
select pg_temp.expect_equal((select public.next_member_id('change')), 'cf601', 'next Change ID after cf600');

insert into public.people (academy, contact_id, full_name, member_id) values
  ('xfit', '00000000-0000-0000-0000-0000000000c2', 'X member 9', 'x9'),
  ('xfit', '00000000-0000-0000-0000-0000000000c2', 'X member 10', 'x10');
select pg_temp.expect_equal((select public.next_member_id('xfit')), 'x11', 'X Fit compares numbers, not text');

select pg_temp.expect_error($$insert into public.people (academy, contact_id, full_name, member_id) values ('change', '00000000-0000-0000-0000-0000000000c1', 'Dup', 'cf600')$$, '23505', 'same ID twice');
select pg_temp.expect_error($$insert into public.people (academy, contact_id, full_name, member_id) values ('change', '00000000-0000-0000-0000-0000000000c1', 'Bad', 'x5')$$, '23514', 'x ID not allowed at Change');
select pg_temp.expect_error($$insert into public.people (academy, contact_id, full_name, member_id) values ('xfit', '00000000-0000-0000-0000-0000000000c2', 'Bad', 'cf1')$$, '23514', 'cf ID not allowed at X Fit');
select pg_temp.expect_error($$insert into public.people (academy, contact_id, full_name, member_id) values ('change', '00000000-0000-0000-0000-0000000000c1', 'Bad', 'CF601')$$, '23514', 'IDs must be small letters');
select pg_temp.expect_error($$insert into public.people (academy, contact_id, full_name) values ('xfit', '00000000-0000-0000-0000-0000000000c1', 'Cross')$$, '23503', 'person cannot use a contact from the other academy');
select pg_temp.expect_error($$insert into public.people (academy, contact_id, full_name, program) values ('xfit', '00000000-0000-0000-0000-0000000000c2', 'Prog', 'Ladies')$$, '23514', 'programs are Change only');
select pg_temp.expect_error($$insert into public.people (academy, contact_id, full_name) values ('change', '00000000-0000-0000-0000-0000000000c1', '   ')$$, '23514', 'name cannot be empty');

-- Never reuse an ID, even after the person is deleted.
delete from public.people where id = '00000000-0000-0000-0000-0000000000a3';
select pg_temp.expect_error($$insert into public.people (academy, contact_id, full_name, member_id) values ('change', '00000000-0000-0000-0000-0000000000c1', 'Reuse', 'cf600')$$, '23505', 'a deleted ID can never be reused');
select pg_temp.expect_equal((select public.next_member_id('change')), 'cf601', 'next ID still skips the retired cf600');

-- ---------------------------------------------------------------- leads
insert into public.leads (id, academy, contact_id, name) values
  ('00000000-0000-0000-0000-0000000000e1', 'change', '00000000-0000-0000-0000-0000000000c1', 'Lead One');
select pg_temp.expect_equal((select status from public.leads where id = '00000000-0000-0000-0000-0000000000e1'), 'New', 'new lead starts as New');
select pg_temp.expect_error($$update public.leads set status = 'Maybe' where id = '00000000-0000-0000-0000-0000000000e1'$$, '23514', 'unknown lead status');
select pg_temp.expect_error($$insert into public.leads (academy, contact_id, name, source) values ('change', '00000000-0000-0000-0000-0000000000c1', 'Tour', 'Guest/Tour')$$, '23514', 'Guest/Tour is X Fit only');
select pg_temp.expect_error($$insert into public.leads (academy, contact_id, name, suggested_package_id) values ('change', '00000000-0000-0000-0000-0000000000c1', 'Cross', (select id from public.packages where academy = 'xfit' and name = 'Unlimited'))$$, '23503', 'lead cannot suggest a package from the other academy');
select pg_temp.expect_error($$insert into public.leads (academy, contact_id, name, expected_egp) values ('change', '00000000-0000-0000-0000-0000000000c1', 'Neg', -1)$$, '23514', 'expected money cannot be negative');
update public.leads set status = 'Interested' where id = '00000000-0000-0000-0000-0000000000e1';

-- ---------------------------------------------------------------- follow-ups and timeline
insert into public.follow_ups (academy, lead_id, result, next_date) values
  ('change', '00000000-0000-0000-0000-0000000000e1', 'Interested', '2026-12-21');
select pg_temp.expect_error($$insert into public.follow_ups (academy, result) values ('change', 'Interested')$$, '23514', 'a call belongs to a lead or a person');
select pg_temp.expect_error($$insert into public.follow_ups (academy, lead_id, result) values ('change', '00000000-0000-0000-0000-0000000000e1', 'Paid')$$, '23514', 'Paid is not a call result');
insert into public.timeline_events (academy, lead_id, title) values
  ('change', '00000000-0000-0000-0000-0000000000e1', 'Lead created');
select pg_temp.expect_error($$insert into public.timeline_events (academy, title) values ('change', 'Nobody')$$, '23514', 'timeline needs a person or a lead');

-- ---------------------------------------------------------------- memberships and payments
insert into public.memberships (id, academy, person_id, package_id, package_name, start_date, end_date) values
  ('00000000-0000-0000-0000-0000000000b1', 'change', '00000000-0000-0000-0000-0000000000a1',
   (select id from public.packages where academy = 'change' and name = '6 months'), '6 months', '2026-12-01', '2027-06-01');
select pg_temp.expect_error($$insert into public.memberships (academy, person_id, package_name, start_date, end_date) values ('change', '00000000-0000-0000-0000-0000000000a1', 'x', '2026-12-10', '2026-12-01')$$, '23514', 'end date before start date');
select pg_temp.expect_error($$insert into public.memberships (academy, person_id, package_name, start_date, end_date, status) values ('change', '00000000-0000-0000-0000-0000000000a1', 'x', '2026-12-01', '2026-12-31', 'gone')$$, '23514', 'unknown member status');
select pg_temp.expect_error($$insert into public.memberships (academy, person_id, package_name, start_date, end_date) values ('xfit', '00000000-0000-0000-0000-0000000000a1', 'x', '2026-12-01', '2026-12-31')$$, '23503', 'membership cannot use a person from the other academy');

insert into public.payments (academy, person_id, membership_id, amount_egp, method, receipt_no) values
  ('change', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', 12000, 'Paymob QNB', 'R-1001');
select pg_temp.expect_error($$insert into public.payments (academy, person_id, amount_egp, method) values ('change', '00000000-0000-0000-0000-0000000000a1', 0, 'Cash')$$, '23514', 'payment must be more than 0');
select pg_temp.expect_error($$insert into public.payments (academy, person_id, amount_egp, method) values ('change', '00000000-0000-0000-0000-0000000000a1', 500, 'Visa')$$, '23514', 'unknown payment method');
select pg_temp.expect_error($$insert into public.payments (academy, person_id, amount_egp, method, receipt_no) values ('change', '00000000-0000-0000-0000-0000000000a1', 500, 'Cash', 'R-1001')$$, '23505', 'receipt number used twice');
select pg_temp.expect_error($$insert into public.payments (academy, person_id, membership_id, amount_egp, method) values ('xfit', '00000000-0000-0000-0000-0000000000a1', null, 500, 'Cash')$$, '23503', 'payment cannot use a person from the other academy');

-- ---------------------------------------------------------------- targets
insert into public.targets (academy, month, amount_egp) values ('change', '2026-12-01', 150000);
select pg_temp.expect_error($$insert into public.targets (academy, month, amount_egp) values ('change', '2026-12-01', 160000)$$, '23505', 'one target per academy per month');
select pg_temp.expect_error($$insert into public.targets (academy, month, amount_egp) values ('xfit', '2026-12-15', 100000)$$, '23514', 'target month must be the 1st');
select pg_temp.expect_error($$insert into public.targets (academy, month, amount_egp) values ('xfit', '2027-01-01', 0)$$, '23514', 'target must be more than 0');

-- ---------------------------------------------------------------- security (RLS)
select pg_temp.expect_equal(
  (select count(*) from pg_tables where schemaname = 'public' and not rowsecurity)::text, '0',
  'Row Level Security is on for every table');

-- A logged-in user who is NOT the owner sees nothing and writes nothing.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
set local role authenticated;
select pg_temp.expect_equal((select count(*) from public.packages)::text, '0', 'a stranger sees no packages');
select pg_temp.expect_equal((select count(*) from public.people)::text, '0', 'a stranger sees no people');
select pg_temp.expect_error($$insert into public.targets (academy, month, amount_egp) values ('xfit', '2027-01-01', 100000)$$, '42501', 'a stranger cannot write');
reset role;

-- The owner sees and writes everything, but cannot change or delete used IDs.
insert into auth.users (id, instance_id, aud, role, email) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-test@example.invalid');
insert into public.app_owner (user_id) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
set local role authenticated;
select pg_temp.expect_equal((select count(*) from public.packages)::text, '30', 'the owner sees all 30 packages');
insert into public.targets (academy, month, amount_egp) values ('xfit', '2027-02-01', 100000);
select pg_temp.expect_equal((select public.next_member_id('change')), 'cf601', 'the owner can ask for the next ID');
delete from public.used_ids;
select pg_temp.expect_equal((select (count(*) > 0)::text from public.used_ids), 'true', 'used IDs cannot be deleted');
reset role;

-- Not logged in at all (anon) = blocked.
set local role anon;
select pg_temp.expect_error($$select count(*) from public.packages$$, '42501', 'anon cannot read packages');
select pg_temp.expect_error($$select public.is_owner()$$, '42501', 'anon cannot call is_owner');
reset role;

rollback;
select 'ALL DATABASE RULE TESTS PASSED' as result;
