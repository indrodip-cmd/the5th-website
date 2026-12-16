-- Defense-in-depth: these tables are written and read only by server code
-- using the service-role key (which bypasses RLS). No client ever uses the
-- anon/authenticated key against Supabase in this app, but enabling RLS
-- with zero policies means that if one ever did (now or in a future
-- change), Postgres denies every row to anon/authenticated by default
-- instead of silently exposing signed agreements, revenue reports and
-- AI-drafted site copy.
alter table public.agreements enable row level security;
alter table public.agreement_revenue_reports enable row level security;
alter table public.site_proposals enable row level security;
