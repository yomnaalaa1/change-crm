-- Lead function tests (Phase 5). Run the WHOLE file in one go. It rolls everything back.
-- It acts as the owner (like the real app), so Row Level Security is also tested.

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

insert into auth.users (id, instance_id, aud, role, email) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-test@example.invalid');
insert into public.app_owner (user_id) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);

-- Remembers the ids of the leads created below.
create temp table t (name text primary key, id uuid);
grant all on t to authenticated;

set local role authenticated;

-- ---------------------------------------------------------------- create_lead

insert into t select 'lead1', public.create_lead(
  'change', '  Marwa Samir ', '201015336450', true, null, 'Meta ad', 'Ladies', 'Asked about evenings');
select pg_temp.expect_equal((select name from public.leads where id = (select id from t where name = 'lead1')), 'Marwa Samir', 'name is trimmed');
select pg_temp.expect_equal((select status from public.leads where id = (select id from t where name = 'lead1')), 'New', 'new lead is New');
select pg_temp.expect_equal((select count(*) from public.contacts where phone = '201015336450' and academy = 'change')::text, '1', 'one contact was created');
select pg_temp.expect_equal((select title from public.timeline_events where lead_id = (select id from t where name = 'lead1')), 'Lead created', 'timeline has Lead created');

-- A sibling: same phone, joins the same family contact.
insert into t select 'lead2', public.create_lead(
  'change', 'Omar Samir', '201015336450', true, null, 'Referral', 'Juniors', null,
  (select contact_id from public.leads where id = (select id from t where name = 'lead1')));
select pg_temp.expect_equal((select count(*) from public.contacts where phone = '201015336450' and academy = 'change')::text, '1', 'no second contact for the sibling');
select pg_temp.expect_equal((select count(*) from public.leads where contact_id = (select contact_id from public.leads where id = (select id from t where name = 'lead1')))::text, '2', 'two leads share one contact');

-- A phone that needs checking is kept, not guessed.
insert into t select 'lead3', public.create_lead(
  'change', 'Foreign Guest', '13369787644', false, 'foreign number', 'Walk-in', null, null);
select pg_temp.expect_equal((select phone_valid::text from public.contacts where phone = '13369787644'), 'false', 'unfixable phone is flagged');

-- No phone at all.
insert into t select 'lead4', public.create_lead('xfit', 'No Phone', '', false, 'missing', 'Manual', null, null);
select pg_temp.expect_equal((select phone from public.contacts where id = (select contact_id from public.leads where id = (select id from t where name = 'lead4'))), null, 'empty phone becomes null');

select pg_temp.expect_error($$select public.create_lead('change', 'Bad', '201015336451', true, null, 'Newspaper', null, null)$$, '23514', 'unknown source');
select pg_temp.expect_error($$select public.create_lead('xfit', 'Bad', '201015336452', true, null, 'Manual', 'Ladies', null)$$, '23514', 'program is Change only');
select pg_temp.expect_error($$select public.create_lead('change', 'Dup', '201015336450', true, null, 'Manual', null, null)$$, '23505', 'same phone again without joining the contact');
select pg_temp.expect_error($$select public.create_lead('change', '   ', '201015336453', true, null, 'Manual', null, null)$$, '23514', 'name cannot be empty');
select pg_temp.expect_equal((select count(*) from public.contacts where phone = '201015336453')::text, '0', 'a failed lead leaves no contact behind');

-- ---------------------------------------------------------------- log_call
select public.log_call((select id from t where name = 'lead1'), 'Interested', '2026-12-21', ' Wants evenings ');
select pg_temp.expect_equal((select status from public.leads where id = (select id from t where name = 'lead1')), 'Interested', 'status follows the call');
select pg_temp.expect_equal((select next_follow_up::text from public.leads where id = (select id from t where name = 'lead1')), '2026-12-21', 'next call date saved');
select pg_temp.expect_equal((select note from public.follow_ups where lead_id = (select id from t where name = 'lead1')), 'Wants evenings', 'note is trimmed');
select pg_temp.expect_equal((select count(*) from public.timeline_events where lead_id = (select id from t where name = 'lead1') and kind = 'call')::text, '1', 'call is on the timeline');

-- A call that cannot be saved changes nothing.
select pg_temp.expect_error($$select public.log_call((select id from t where name = 'lead1'), 'Paid', null, null)$$, '23514', 'Paid is not a call result');
select pg_temp.expect_equal((select status from public.leads where id = (select id from t where name = 'lead1')), 'Interested', 'a failed call leaves the lead as it was');
select pg_temp.expect_error($$select public.log_call('00000000-0000-0000-0000-000000000000', 'Far', null, null)$$, 'P0002', 'unknown lead');

-- ---------------------------------------------------------------- set_lead_package
select public.set_lead_package(
  (select id from t where name = 'lead1'),
  (select id from public.packages where academy = 'change' and name = '6 months'),
  12000);
select pg_temp.expect_equal((select expected_egp::text from public.leads where id = (select id from t where name = 'lead1')), '12000', 'expected money saved');
select pg_temp.expect_equal((select p.name from public.leads l join public.packages p on p.id = l.suggested_package_id where l.id = (select id from t where name = 'lead1')), '6 months', 'package saved');
select pg_temp.expect_equal((select note from public.timeline_events where lead_id = (select id from t where name = 'lead1') and kind = 'package'), '6 months · 12000 EGP', 'package is on the timeline');
select pg_temp.expect_error($$select public.set_lead_package((select id from t where name = 'lead1'), (select id from public.packages where academy = 'xfit' and name = 'Unlimited'), 3700)$$, 'P0002', 'package from the other academy');
select pg_temp.expect_error($$select public.set_lead_package((select id from t where name = 'lead1'), (select id from public.packages where academy = 'change' and name = '1 month'), -5)$$, '23514', 'negative expected money');

-- A closed result clears the expected money.
select public.log_call((select id from t where name = 'lead1'), 'Far', null, 'Lives far away');
select pg_temp.expect_equal((select expected_egp::text from public.leads where id = (select id from t where name = 'lead1')), '0', 'closed lead has no expected money');
select pg_temp.expect_equal((select status from public.leads where id = (select id from t where name = 'lead1')), 'Far', 'status is Far');

-- ---------------------------------------------------------------- package_popularity
insert into public.contacts (id, academy, phone) values
  ('00000000-0000-0000-0000-0000000000c1', 'change', '201000000001');
insert into public.people (id, academy, contact_id, full_name, program) values
  ('00000000-0000-0000-0000-0000000000a1', 'change', '00000000-0000-0000-0000-0000000000c1', 'P1', 'Ladies'),
  ('00000000-0000-0000-0000-0000000000a2', 'change', '00000000-0000-0000-0000-0000000000c1', 'P2', 'Ladies'),
  ('00000000-0000-0000-0000-0000000000a3', 'change', '00000000-0000-0000-0000-0000000000c1', 'P3', 'Ladies'),
  ('00000000-0000-0000-0000-0000000000a4', 'change', '00000000-0000-0000-0000-0000000000c1', 'P4', 'Mixed');
insert into public.memberships (academy, person_id, package_name, start_date, end_date) values
  ('change', '00000000-0000-0000-0000-0000000000a1', '6 months', '2026-01-01', '2026-07-01'),
  ('change', '00000000-0000-0000-0000-0000000000a2', '6 months', '2026-01-01', '2026-07-01'),
  ('change', '00000000-0000-0000-0000-0000000000a3', '1 month', '2026-01-01', '2026-02-01'),
  ('change', '00000000-0000-0000-0000-0000000000a4', '3 months', '2026-01-01', '2026-04-01');
select pg_temp.expect_equal((select package_name from public.package_popularity('change', 'Ladies') limit 1), '6 months', 'Ladies buy 6 months most');
select pg_temp.expect_equal((select purchases::text from public.package_popularity('change', 'Ladies') limit 1), '2', 'two Ladies bought 6 months');
select pg_temp.expect_equal((select count(*) from public.package_popularity('change', 'Ladies'))::text, '2', 'Ladies bought 2 different packages');
select pg_temp.expect_equal((select count(*) from public.package_popularity('change', null))::text, '3', 'whole academy has 3 packages');
select pg_temp.expect_equal((select count(*) from public.package_popularity('xfit', null))::text, '0', 'X Fit has no sales yet');

-- ---------------------------------------------------------------- anon is blocked
reset role;
set local role anon;
select pg_temp.expect_error($$select public.log_call('00000000-0000-0000-0000-000000000000', 'Far', null, null)$$, '42501', 'anon cannot call log_call');
select pg_temp.expect_error($$select public.create_lead('change', 'x', null, false, null, 'Manual', null, null)$$, '42501', 'anon cannot call create_lead');
reset role;

rollback;
select 'ALL LEAD FUNCTION TESTS PASSED' as result;
