-- Safety timer for the /gravity emails. Every ten minutes, and only when someone
-- finished the form in the last day, it asks the site to send any booking or
-- rejection email that did not go out from the visitor's page.
select cron.schedule('gravity-watch', '*/10 * * * *', $job$
  select net.http_post(
    url := 'https://the5thglobal.consulting/api/cron/gravity-watch',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (select value #>> '{}' from public.vanguard_config where key = 'gravity_timer_key')),
    body := '{}'::jsonb, timeout_milliseconds := 55000)
  where exists (select 1 from public.crm_activities where title = 'New lead — gravity-apply' and created_at > now() - interval '1 day');
$job$);

-- The daily or weekly lead count is off until this says "daily" or "weekly".
insert into public.vanguard_config (key, value, updated_by)
values ('gravity_report', to_jsonb('off'::text), 'migration')
on conflict (key) do nothing;
