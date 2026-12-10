-- Monthly revenue reports for the 3X guarantee. One row per agreement per month. Server-only (service role).
create table if not exists public.agreement_revenue_reports (
  id uuid primary key default gen_random_uuid(),
  agreement_id uuid not null references public.agreements(id) on delete cascade,
  month date not null,
  amount numeric(14,2) not null check (amount >= 0),
  currency text not null,
  new_clients integer not null default 0 check (new_clients >= 0),
  evidence_links text[] not null default '{}',
  note text,
  status text not null default 'submitted' check (status in ('submitted','verified','rejected')),
  admin_note text,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (agreement_id, month)
);
create index if not exists agreement_revenue_reports_agreement_idx on public.agreement_revenue_reports (agreement_id, month desc);
alter table public.agreement_revenue_reports enable row level security;
