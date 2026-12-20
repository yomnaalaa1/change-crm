-- Phase 3, migration 3: packages and prices from docs/DOMAIN.md.
-- Prices change over time: edit them here in the table, never in the app code.
-- Old packages (sold = false) are kept only so imported history still has a name.
-- Their prices are not known, so they are 0.

insert into public.packages (academy, name, price_egp, duration, people_count, per_person, sold, sort_order)
values
  -- Change Fitness Academy
  ('change', '1 month', 4000, '1 month', 1, false, true, 10),
  ('change', '3 months', 7000, '3 months', 1, false, true, 20),
  ('change', '6 months', 12000, '6 months', 1, false, true, 30),
  ('change', 'Annual', 17000, '12 months', 1, false, true, 40),
  ('change', 'Couples', 13600, '12 months', 2, true, true, 50),
  ('change', 'Group of 3', 11900, '12 months', 3, true, true, 60),
  ('change', 'Private 8 sessions', 5500, '1 month', 1, false, true, 70),
  ('change', 'Private 10 sessions', 6500, '1 month', 1, false, true, 80),
  ('change', 'Private 15 sessions', 8500, '6 weeks', 1, false, true, 90),
  ('change', '12 sessions', 0, null, 1, false, false, 900),
  ('change', 'Competitive Program', 0, null, 1, false, false, 910),
  ('change', '1 month Morning', 0, '1 month', 1, false, false, 920),
  -- X Fit
  ('xfit', '1 session', 400, '1 month', 1, false, true, 10),
  ('xfit', '6 sessions', 1400, '1 month', 1, false, true, 20),
  ('xfit', '8 sessions', 1800, '1 month', 1, false, true, 30),
  ('xfit', '12 sessions (monthly)', 2500, '1 month', 1, false, true, 40),
  ('xfit', 'Unlimited', 3700, '1 month', 1, false, true, 50),
  ('xfit', 'Open gym 1 day', 200, '1 day', 1, false, true, 60),
  ('xfit', 'Open gym 1 week', 1200, '1 week', 1, false, true, 70),
  ('xfit', 'Open gym 1 month', 2000, '1 month', 1, false, true, 80),
  ('xfit', '12 sessions (sessions pack)', 2800, '2 months', 1, false, true, 90),
  ('xfit', '24 sessions', 5000, '3 months', 1, false, true, 100),
  ('xfit', '50 sessions', 7800, '5 months', 1, false, true, 110),
  ('xfit', 'Private 1 session', 500, null, 1, false, true, 120),
  ('xfit', 'Private 8 sessions', 3900, '1 month', 1, false, true, 130),
  ('xfit', 'Private 12 sessions', 4950, '1.5 months', 1, false, true, 140),
  ('xfit', 'Private 20 sessions', 7200, '2 months', 1, false, true, 150),
  ('xfit', 'Private 30 sessions', 9400, '3 months', 1, false, true, 160),
  ('xfit', 'XKids (6-13)', 2750, '1 month', 1, false, true, 170),
  ('xfit', 'XHer (ladies)', 2750, '1 month', 1, false, true, 180);
