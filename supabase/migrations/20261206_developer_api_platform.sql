-- Developer API platform (3I.9): API keys for external software to read/
-- write this CRM, and outbound webhook subscriptions so external software
-- is notified the moment something happens here (opportunity won, booking,
-- payment) instead of polling. Mirrors how Stripe/Zapier expose a platform.
-- Applied directly via the Supabase MCP on 2026-12-06 — this file is the
-- record of that change, kept in sync with supabase/migrations convention.

create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  key_prefix text not null,           -- shown in UI, e.g. "t5_live_a1b2c3d4"
  key_hash text not null unique,      -- sha256(full secret) — the secret itself is never stored
  scopes text[] not null default '{}',
  created_by text,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
create index if not exists api_keys_hash_idx on public.api_keys (key_hash) where revoked_at is null;

create table if not exists public.api_webhook_subscriptions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text not null,
  secret text not null,               -- HMAC signing secret, shown once at creation
  events text[] not null default '{}', -- event type names, or {'*'} for everything
  enabled boolean not null default true,
  created_by text,
  created_at timestamptz not null default now(),
  last_delivery_at timestamptz,
  last_status text,
  fail_count int not null default 0
);

create table if not exists public.api_webhook_deliveries (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.api_webhook_subscriptions(id) on delete cascade,
  event_type text not null,
  payload jsonb not null default '{}',
  status text not null default 'pending' check (status in ('pending','delivered','failed')),
  attempts int not null default 0,
  response_code int,
  response_body text,
  created_at timestamptz not null default now(),
  delivered_at timestamptz
);
create index if not exists api_webhook_deliveries_sub_idx on public.api_webhook_deliveries (subscription_id, created_at desc);

alter table public.api_keys enable row level security;
alter table public.api_webhook_subscriptions enable row level security;
alter table public.api_webhook_deliveries enable row level security;
-- Service-role only (same posture as every other admin/CRM table here — the
-- app's service-role client bypasses RLS; no anon/authenticated policy is
-- defined on purpose, matching crm_contacts etc. in this project).
