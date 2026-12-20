-- Phase 3, migration 1: core tables.
-- Two academies share these tables. Every row has an `academy` column ('change' or 'xfit'),
-- and the composite foreign keys (id, academy) make it impossible to link rows across academies.
-- Money is whole EGP integers. Timestamps are UTC (shown in Africa/Cairo by the app).

-- The single owner of the CRM (Yomna). Filled in once her login exists (Phase 4).
create table public.app_owner (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- One phone = one family contact.
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  academy text not null check (academy in ('change', 'xfit')),
  phone text,
  phone_valid boolean not null default true,
  phone_note text,
  label text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, academy),
  constraint contacts_phone_format
    check (phone is null or not phone_valid or phone ~ '^201[0125][0-9]{8}$')
);
-- No duplicates: a valid phone exists once per academy.
create unique index contacts_academy_phone_key
  on public.contacts (academy, phone) where phone is not null and phone_valid;

-- Packages and prices (never hard-code prices in the app).
create table public.packages (
  id uuid primary key default gen_random_uuid(),
  academy text not null check (academy in ('change', 'xfit')),
  name text not null,
  price_egp integer not null check (price_egp >= 0),
  -- Text such as '1 month', '6 weeks', '1.5 months', '1 day'. Null = no expiry (private single session).
  duration text check (duration is null or duration ~ '^([0-9]+(\.5)? months?|[0-9]+ (weeks?|days?))$'),
  people_count integer not null default 1 check (people_count >= 1),
  per_person boolean not null default false,
  sold boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, academy),
  unique (academy, name)
);

-- One human. Several people can share one contact (siblings on a parent's phone).
create table public.people (
  id uuid primary key default gen_random_uuid(),
  academy text not null check (academy in ('change', 'xfit')),
  contact_id uuid not null,
  full_name text not null check (length(trim(full_name)) > 0),
  -- cf600 (Change), x1 (X Fit), or an old Gold's 10xxx ID. Small letters only.
  member_id text,
  program text check (program in ('Ladies', 'Juniors', 'Mixed')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, academy),
  foreign key (contact_id, academy) references public.contacts (id, academy),
  constraint people_member_id_format check (
    member_id is null
    or (academy = 'change' and member_id ~ '^(cf[0-9]+|10[0-9]{3})$')
    or (academy = 'xfit' and member_id ~ '^x[0-9]+$')
  ),
  -- Programs exist only at Change.
  constraint people_program_change_only check (program is null or academy = 'change')
);
create unique index people_academy_member_id_key
  on public.people (academy, member_id) where member_id is not null;
create index people_contact_idx on public.people (contact_id);

-- Every member ID ever used. Rows are never deleted, so an ID can never be reused.
create table public.used_ids (
  academy text not null check (academy in ('change', 'xfit')),
  member_id text not null,
  person_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (academy, member_id)
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  academy text not null check (academy in ('change', 'xfit')),
  contact_id uuid not null,
  person_id uuid,
  name text not null check (length(trim(name)) > 0),
  status text not null default 'New' check (status in (
    'New', 'No answer', 'Interested', 'Invited', 'Trial booked', 'Came',
    'Thinking', 'Paid', 'Not interested', 'Far'
  )),
  source text not null default 'Manual'
    check (source in ('Meta ad', 'Walk-in', 'Referral', 'Guest/Tour', 'Manual')),
  program text check (program in ('Ladies', 'Juniors', 'Mixed')),
  suggested_package_id uuid,
  -- The amount Yomna confirmed for "expected" money.
  expected_egp integer not null default 0 check (expected_egp >= 0),
  next_follow_up date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, academy),
  foreign key (contact_id, academy) references public.contacts (id, academy),
  foreign key (person_id, academy) references public.people (id, academy),
  foreign key (suggested_package_id, academy) references public.packages (id, academy),
  constraint leads_program_change_only check (program is null or academy = 'change'),
  constraint leads_guest_tour_xfit_only check (source <> 'Guest/Tour' or academy = 'xfit')
);
create index leads_academy_status_idx on public.leads (academy, status);
create index leads_next_follow_up_idx on public.leads (academy, next_follow_up);
create index leads_contact_idx on public.leads (contact_id);
create index leads_person_idx on public.leads (person_id);
create index leads_package_idx on public.leads (suggested_package_id);

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  academy text not null check (academy in ('change', 'xfit')),
  person_id uuid not null,
  package_id uuid,
  -- Kept as text so old packages that are no longer sold still show correctly.
  package_name text not null,
  start_date date not null,
  end_date date not null,
  -- Recalculated every night.
  status text not null default 'active'
    check (status in ('active', 'expiring_soon', 'expired', 'inactive', 'renewed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, academy),
  foreign key (person_id, academy) references public.people (id, academy),
  foreign key (package_id, academy) references public.packages (id, academy),
  constraint memberships_dates_in_order check (end_date >= start_date)
);
create index memberships_person_idx on public.memberships (person_id);
create index memberships_package_idx on public.memberships (package_id);
create index memberships_academy_end_idx on public.memberships (academy, end_date);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  academy text not null check (academy in ('change', 'xfit')),
  person_id uuid not null,
  membership_id uuid,
  amount_egp integer not null check (amount_egp > 0),
  method text not null
    check (method in ('Paymob QNB', 'Paymob CIB', 'Cash', 'Bank transfer', 'Sympl')),
  receipt_no text,
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (id, academy),
  foreign key (person_id, academy) references public.people (id, academy),
  foreign key (membership_id, academy) references public.memberships (id, academy)
);
create unique index payments_academy_receipt_key
  on public.payments (academy, receipt_no) where receipt_no is not null;
create index payments_person_idx on public.payments (person_id);
create index payments_membership_idx on public.payments (membership_id);
create index payments_academy_paid_at_idx on public.payments (academy, paid_at);

-- Every logged call.
create table public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  academy text not null check (academy in ('change', 'xfit')),
  lead_id uuid,
  person_id uuid,
  result text not null check (result in (
    'No answer', 'Interested', 'Invited', 'Trial booked', 'Came',
    'Thinking', 'Not interested', 'Far'
  )),
  note text,
  next_date date,
  called_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  foreign key (lead_id, academy) references public.leads (id, academy),
  foreign key (person_id, academy) references public.people (id, academy),
  constraint follow_ups_has_target check (lead_id is not null or person_id is not null)
);
create index follow_ups_lead_idx on public.follow_ups (lead_id);
create index follow_ups_person_idx on public.follow_ups (person_id);
create index follow_ups_academy_next_idx on public.follow_ups (academy, next_date);

create table public.timeline_events (
  id uuid primary key default gen_random_uuid(),
  academy text not null check (academy in ('change', 'xfit')),
  person_id uuid,
  lead_id uuid,
  kind text not null default 'note',
  title text not null,
  note text,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  foreign key (person_id, academy) references public.people (id, academy),
  foreign key (lead_id, academy) references public.leads (id, academy),
  constraint timeline_has_target check (person_id is not null or lead_id is not null)
);
create index timeline_person_idx on public.timeline_events (person_id, occurred_at);
create index timeline_lead_idx on public.timeline_events (lead_id, occurred_at);

-- Monthly target per academy. `month` is the first day of the month.
create table public.targets (
  id uuid primary key default gen_random_uuid(),
  academy text not null check (academy in ('change', 'xfit')),
  month date not null check (extract(day from month) = 1),
  amount_egp integer not null check (amount_egp > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (academy, month)
);

-- Log of nightly jobs and backups (used in a later phase).
create table public.sync_log (
  id uuid primary key default gen_random_uuid(),
  job text not null,
  status text not null check (status in ('ok', 'failed')),
  details jsonb,
  ran_at timestamptz not null default now()
);
