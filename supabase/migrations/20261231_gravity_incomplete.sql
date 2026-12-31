-- People who finished the /gravity form but have not booked a call yet.
-- NOT APPLIED YET. Apply this first; it creates tables and functions only and sends nothing.
-- The timer is in 20261231_gravity_incomplete_timer.sql.

create table if not exists public.gravity_applications (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  name text, phone text, answers text, qualification text, source text,
  status text not null default 'application_started_not_booked'
    check (status in ('application_started_not_booked','booked','cancelled','unsubscribed')),
  run int not null default 1,                 -- goes up when someone applies again a month or more later
  started_at timestamptz not null default now(),
  stopped_at timestamptz, booking_uid text,
  newsletter_text text,                       -- the exact newsletter line they saw; empty means no newsletter
  brevo_sync_at timestamptz,                  -- when the next Brevo update is due; empty means up to date
  beehiiv_sync_at timestamptz,
  sync_attempts int not null default 0, sync_error text,
  updated_at timestamptz not null default now()
);

create table if not exists public.gravity_reminders (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.gravity_applications(id) on delete cascade,
  run int not null,
  step int not null check (step between 1 and 5),   -- never more than five
  due_at timestamptz not null, expires_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','sending','sent','failed','missed','cancelled','unknown')),
  attempts int not null default 0, claimed_at timestamptz, sent_at timestamptz,
  provider_message_id text, error text,
  unique (application_id, run, step)                -- never the same reminder twice
);
create index if not exists gravity_reminders_due_idx on public.gravity_reminders (due_at) where status = 'pending';

alter table public.gravity_applications enable row level security;
alter table public.gravity_reminders enable row level security;
revoke all on public.gravity_applications, public.gravity_reminders from anon, authenticated;
grant all on public.gravity_applications, public.gravity_reminders to service_role;

-- Starts the reminders. A second form within 30 days updates the answers but never adds more emails.
create or replace function public.gravity_application_start(p_email text, p_name text, p_phone text, p_answers text, p_qualification text, p_source text, p_newsletter text)
returns text language plpgsql set search_path = public as $$
declare a public.gravity_applications; e text := lower(trim(p_email)); fresh boolean := false;
begin
  if exists (select 1 from email_unsubscribes where email = e) then return 'unsubscribed'; end if;
  insert into gravity_applications (email) values (e) on conflict (email) do nothing;
  fresh := found;
  select * into a from gravity_applications where email = e for update;
  if not fresh and a.started_at > now() - interval '30 days' then
    update gravity_applications set name = coalesce(nullif(p_name,''), name), phone = coalesce(nullif(p_phone,''), phone),
      answers = coalesce(nullif(p_answers,''), answers), qualification = coalesce(nullif(p_qualification,''), qualification),
      brevo_sync_at = now(), sync_attempts = 0, updated_at = now() where id = a.id;
    return 'already_started';
  end if;
  update gravity_applications set name = p_name, phone = p_phone, answers = p_answers, qualification = p_qualification, source = p_source,
    status = 'application_started_not_booked', run = case when fresh then 1 else a.run + 1 end, started_at = now(), stopped_at = null, booking_uid = null,
    newsletter_text = nullif(p_newsletter,''), brevo_sync_at = now(),
    -- Beehiiv waits an hour: someone who books right away joins as "booked" and gets the welcome email.
    beehiiv_sync_at = case when nullif(p_newsletter,'') is null then null else now() + interval '1 hour' end,
    sync_attempts = 0, sync_error = null, updated_at = now() where id = a.id returning * into a;
  update gravity_reminders set status = 'cancelled', error = 'newer application' where application_id = a.id and run < a.run and status = 'pending';
  -- Each reminder expires when the next one is due, so a late timer can never send two together.
  insert into gravity_reminders (application_id, run, step, due_at, expires_at)
  select a.id, a.run, s, a.started_at + make_interval(hours => h), a.started_at + make_interval(hours => n)
  from (values (1,1,24),(2,24,48),(3,48,72),(4,72,120),(5,120,144)) t(s,h,n)
  on conflict do nothing;
  return 'started';
end $$;

-- Stops every reminder that has not gone out. p_uid is the Cal.com booking.
create or replace function public.gravity_application_stop(p_emails text[], p_status text, p_uid text default null)
returns int language plpgsql set search_path = public as $$
declare ids uuid[];
begin
  if p_status not in ('booked','cancelled','unsubscribed') then raise exception 'unknown status %', p_status; end if;
  select array_agg(id) into ids from (
    select id from gravity_applications where email in (select lower(trim(x)) from unnest(p_emails) x)
      -- A cancelled old booking must not undo a newer one.
      and (p_status <> 'cancelled' or p_uid is null or booking_uid is null or booking_uid = p_uid)
    order by id for update) z;
  if ids is null then return 0; end if;
  update gravity_reminders set status = 'cancelled', error = p_status where application_id = any(ids) and status = 'pending';
  update gravity_applications set
    status = case when p_status = 'unsubscribed' and status in ('booked','cancelled') then status else p_status end,
    booking_uid = coalesce(p_uid, booking_uid), stopped_at = coalesce(stopped_at, now()),
    brevo_sync_at = now(), sync_attempts = 0,
    beehiiv_sync_at = case when p_status = 'unsubscribed' then null when p_status = 'booked' and newsletter_text is not null then now() else beehiiv_sync_at end,
    updated_at = now()
  where id = any(ids) and not (status = p_status and p_status <> 'unsubscribed' and booking_uid is not distinct from coalesce(p_uid, booking_uid));
  return cardinality(ids);
end $$;

-- Hands due reminders to one worker only. Skips locked rows, so two workers never get the same one.
create or replace function public.gravity_reminders_claim(p_limit int, p_only text[] default null)
returns table (id uuid, step int, attempts int, application_id uuid, email text, name text, phone text, started_at timestamptz)
language plpgsql set search_path = public as $$
begin
  update gravity_reminders r set status = 'missed', error = 'too late to be useful' where r.status = 'pending' and r.expires_at <= now();
  -- The server stopped in the middle of a send. It may have gone out, so it is never sent again.
  update gravity_reminders r set status = 'unknown', error = 'interrupted while sending' where r.status = 'sending' and r.claimed_at < now() - interval '15 minutes';
  return query
  with due as (
    select r.id from gravity_reminders r join gravity_applications a on a.id = r.application_id and a.run = r.run
    where r.status = 'pending' and r.due_at <= now() and a.status = 'application_started_not_booked'
      and not exists (select 1 from email_unsubscribes u where u.email = a.email)
      and (p_only is null or a.email = any(p_only))
    order by r.due_at limit p_limit for update of r skip locked)
  update gravity_reminders r set status = 'sending', claimed_at = now(), attempts = r.attempts + 1
  from due, gravity_applications a where r.id = due.id and a.id = r.application_id
  returning r.id, r.step, r.attempts, a.id, a.email, a.name, a.phone, a.started_at;
end $$;

-- The last check, made in the moment before an email leaves.
create or replace function public.gravity_reminder_ready(p_id uuid)
returns boolean language sql stable set search_path = public as $$
  select exists (select 1 from gravity_reminders r join gravity_applications a on a.id = r.application_id and a.run = r.run
    where r.id = p_id and r.status = 'sending' and a.status = 'application_started_not_booked'
      and not exists (select 1 from email_unsubscribes u where u.email = a.email));
$$;

revoke all on function public.gravity_application_start(text,text,text,text,text,text,text), public.gravity_application_stop(text[],text,text),
  public.gravity_reminders_claim(int,text[]), public.gravity_reminder_ready(uuid) from public, anon, authenticated;
grant execute on function public.gravity_application_start(text,text,text,text,text,text,text), public.gravity_application_stop(text[],text,text),
  public.gravity_reminders_claim(int,text[]), public.gravity_reminder_ready(uuid) to service_role;

-- The switch. off: nothing is recorded or sent. test: only the owner's own addresses
-- (booking_notify_emails). live: everyone. A preview website never goes further than test.
insert into public.vanguard_config (key, value, updated_by) values ('gravity_incomplete', to_jsonb('off'::text), 'migration')
on conflict (key) do nothing;
