alter table public.agreements add column if not exists program text check (program in ('fast-forward','collective'));
