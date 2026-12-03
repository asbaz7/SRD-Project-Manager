-- Runs the water-daily-sync edge function every day at 11:00 Maldives time (06:00 UTC).
create extension if not exists pg_net;
create extension if not exists pg_cron;

-- a random run secret, kept in Vault; the edge function reads it back through this service-role-only function
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'water_sync_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'water_sync_secret', 'Run secret for the water-daily-sync edge function');
  end if;
end $$;

create or replace function public.water_sync_secret() returns text
language sql stable security definer set search_path = public, pg_temp
as $$ select decrypted_secret from vault.decrypted_secrets where name = 'water_sync_secret' limit 1 $$;
revoke all on function public.water_sync_secret() from public, anon, authenticated;
grant execute on function public.water_sync_secret() to service_role;

-- call the function (optionally with a date range) from SQL, e.g. select public.water_sync_run('2026-11-03','2026-12-02');
create or replace function public.water_sync_run(p_from date default null, p_to date default null) returns bigint
language sql security definer set search_path = public, pg_temp
as $$
  select net.http_post(
    url := 'https://nupbpsowqhhkjvsdbstj.supabase.co/functions/v1/water-daily-sync',
    headers := jsonb_build_object('content-type', 'application/json', 'x-sync-secret', public.water_sync_secret()),
    body := jsonb_strip_nulls(jsonb_build_object('from', p_from, 'to', p_to)),
    timeout_milliseconds := 60000)
$$;
revoke all on function public.water_sync_run(date, date) from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname = 'water-daily-sync';
select cron.schedule('water-daily-sync', '0 6 * * *', $$select public.water_sync_run()$$);
