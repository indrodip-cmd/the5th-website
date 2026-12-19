-- Operation Vanguard CRM. Private; accessed only through server routes using the service role.
-- RLS is enabled with NO policies, so anon/authenticated roles cannot read or write.
create table if not exists public.vanguard_people (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  handle text,
  pool text,
  platform text,
  seen_status text not null default 'no' check (seen_status in ('no','yes')),
  seen_at date,
  reply_status text not null default 'none' check (reply_status in ('none','replied','no_reply')),
  reply_at date,
  reply_summary text,
  category text check (category in ('A','B','C','D','E')),
  next_action text,
  followup_date date,
  followup_status text not null default 'none' check (followup_status in ('none','pending','done')),
  call_status text not null default 'none' check (call_status in ('none','booked','completed','no_show','cancelled')),
  call_at timestamptz,
  call_outcome text,
  sale_status text not null default 'none' check (sale_status in ('none','pending','won','lost')),
  sale_at date,
  sale_value numeric(12,2) check (sale_value is null or sale_value >= 0),
  notes text,
  excluded boolean not null default false,
  excluded_reason text,
  excluded_at timestamptz,
  archived boolean not null default false,
  archived_at timestamptz,
  source text not null default 'manual' check (source in ('manual','muse','duet')),
  updated_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists vanguard_people_updated_idx on public.vanguard_people (updated_at desc);
create index if not exists vanguard_people_followup_idx on public.vanguard_people (followup_date) where followup_status = 'pending';

create table if not exists public.vanguard_events (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.vanguard_people(id) on delete cascade,
  at timestamptz not null default now(),
  actor text not null,
  source text not null default 'manual' check (source in ('manual','muse','duet')),
  action text not null,
  changes jsonb
);
create index if not exists vanguard_events_person_idx on public.vanguard_events (person_id, at desc);
create index if not exists vanguard_events_at_idx on public.vanguard_events (at desc);

create table if not exists public.vanguard_config (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text
);

alter table public.vanguard_people enable row level security;
alter table public.vanguard_events enable row level security;
alter table public.vanguard_config enable row level security;
