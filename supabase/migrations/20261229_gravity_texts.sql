-- Text messages for the /gravity funnel: consent, opt-outs and the queue.
-- Only the server (service role) can read or write these tables.
create table if not exists public.text_consents (
  id uuid primary key default gen_random_uuid(),
  email text not null, phone text not null, agreed boolean not null,
  wording text not null, page text not null, timezone text, user_agent text,
  created_at timestamptz not null default now()
);
create index if not exists text_consents_email_idx on public.text_consents (email, created_at desc);

create table if not exists public.text_optouts (
  phone text primary key, channel text, created_at timestamptz not null default now()
);

create table if not exists public.text_jobs (
  id uuid primary key default gen_random_uuid(),
  dedupe text not null unique,
  kind text not null check (kind in ('confirm','h24','h4','h1','noshow','abandon1','abandon2')),
  email text not null, name text, phone text not null, timezone text,
  booking_uid text, call_start timestamptz,
  due_at timestamptz not null, expires_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','sending','sent','failed','missed','cancelled')),
  error text, attempts int not null default 0, sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists text_jobs_due_idx on public.text_jobs (due_at) where status = 'pending';

alter table public.text_consents enable row level security;
alter table public.text_optouts enable row level security;
alter table public.text_jobs enable row level security;
revoke all on public.text_consents, public.text_optouts, public.text_jobs from anon, authenticated;

-- The timer. It looks every five minutes and calls the site only when a text is due.
create extension if not exists pg_net;
insert into public.vanguard_config (key, value, updated_by)
values ('gravity_timer_key', to_jsonb(encode(extensions.gen_random_bytes(32), 'hex')), 'migration')
on conflict (key) do nothing;

select cron.schedule('gravity-texts', '*/5 * * * *', $job$
  select net.http_post(
    url := 'https://the5thglobal.consulting/api/cron/gravity-texts',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (select value #>> '{}' from public.vanguard_config where key = 'gravity_timer_key')),
    body := '{}'::jsonb, timeout_milliseconds := 55000)
  where exists (select 1 from public.text_jobs where status = 'pending' and due_at <= now());
$job$);
