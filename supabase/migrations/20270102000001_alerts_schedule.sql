-- Every 5 minutes, asks supabase/functions/alerts to send whatever is due.
-- Needs the hosted Supabase project, so local copies skip this file.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule('send-alerts', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://qqgrahexhnpwgbkytpde.supabase.co/functions/v1/alerts',
    headers := jsonb_build_object('x-alert-key', (select key from private.alert_key)),
    timeout_milliseconds := 60000)
  where private.alerts_due()
$$);
