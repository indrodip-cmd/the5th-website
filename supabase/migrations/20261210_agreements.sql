-- Signed Programme Participation Agreements. Written only by the server (service role).
create table if not exists public.agreements (
  id uuid primary key default gen_random_uuid(),
  signed_at timestamptz not null default now(),
  name text not null,
  email text not null,
  terms_version text not null,
  terms_hash text not null,
  ticks text[] not null,
  signature_type text not null check (signature_type in ('typed','drawn')),
  signature_text text not null,
  signature_png text,
  ip text,
  user_agent text
);
create index if not exists agreements_email_idx on public.agreements (lower(email), signed_at desc);
alter table public.agreements enable row level security;
