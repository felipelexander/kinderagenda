-- Feriennet einmal pro Woche abholen: Montag 04:17 UTC (05:17 / 06:17 Zürich).
do $$
declare j record;
begin
  for j in select jobid from cron.job where jobname = 'kinderagenda-feriennet' loop
    perform cron.unschedule(j.jobid);
  end loop;
  perform cron.schedule('kinderagenda-feriennet', '17 4 * * 1', $c$ select net.http_post(
    url := 'https://agabxkqmhuzkvorxopkw.supabase.co/functions/v1/kinderagenda-feriennet',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'kinderagenda_cron_secret')),
    body := '{"maxSummaries":60}'::jsonb); $c$);
end $$;
