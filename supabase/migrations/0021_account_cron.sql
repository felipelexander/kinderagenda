-- Eltern-Konten (11.12.2026): täglich 07:13 UTC – Erinnerungen an gemerkte Termine, donnerstags Wochenmail,
-- montags Erinnerung an Philipp (zentrale Inbox), solange Funktionen noch ausgeschaltet sind. Ohne KI, ohne Kosten.
do $$
declare hdr text := $h$jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'kinderagenda_cron_secret'))$h$;
begin
  perform cron.schedule('kinderagenda-account', '13 7 * * *', format($c$ select net.http_post(
    url := 'https://agabxkqmhuzkvorxopkw.supabase.co/functions/v1/kinderagenda-account', headers := %s, body := '{"action":"cron"}'::jsonb); $c$, hdr));
end $$;
