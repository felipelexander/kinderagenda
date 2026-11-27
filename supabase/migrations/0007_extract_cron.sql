-- Webseiten-Quellen einmal pro Woche auswerten (Dienstag 04:23 UTC), jede Quelle als eigener Aufruf.
do $$
declare j record;
begin
  for j in select jobid from cron.job where jobname = 'kinderagenda-extract' loop
    perform cron.unschedule(j.jobid);
  end loop;
  perform cron.schedule('kinderagenda-extract', '23 4 * * 2', $c$ select net.http_post(
    url := 'https://agabxkqmhuzkvorxopkw.supabase.co/functions/v1/kinderagenda-extract',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'kinderagenda_cron_secret')),
    body := jsonb_build_object('maxPages', 12, 'source', s.url))
    from kinderagenda.sources s where s.active and s.kind = 'webpage'; $c$);
end $$;
