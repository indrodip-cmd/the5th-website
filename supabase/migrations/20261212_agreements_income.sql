alter table public.agreements
  add column if not exists income_current numeric,
  add column if not exists income_target numeric,
  add column if not exists income_coach numeric;
