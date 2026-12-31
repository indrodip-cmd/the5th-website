-- NOT APPLIED YET. Apply only after the code is live on the main website.
-- Every five minutes, and only when something is due, it asks the site to send
-- reminders and update Brevo and Beehiiv. Uses the same private key as gravity-texts.
select cron.schedule('gravity-incomplete', '*/5 * * * *', $job$
  select net.http_post(
    url := 'https://the5thglobal.consulting/api/cron/gravity-incomplete',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (select value #>> '{}' from public.vanguard_config where key = 'gravity_timer_key')),
    body := '{}'::jsonb, timeout_milliseconds := 55000)
  where exists (select 1 from public.vanguard_config where key = 'gravity_incomplete' and value #>> '{}' in ('test','live'))
    and (exists (select 1 from public.gravity_reminders where status = 'pending' and due_at <= now())
      or exists (select 1 from public.gravity_applications where brevo_sync_at <= now() or beehiiv_sync_at <= now()));
$job$);
