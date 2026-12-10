-- Schulprüfung regelmässig (Philipp, 10.12.2026): täglich 5 Ausflugsziele der Klassenlager-Regionen,
-- zuerst nie geprüfte, dann alles, was älter als 90 Tage ist. Haiku, ~0.003 USD pro Ziel (~0.45 USD/Monat).
do $$
declare hdr text := $h$jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'kinderagenda_cron_secret'))$h$;
begin
  perform cron.schedule('kinderagenda-schoolcheck', '37 6 * * *', format($c$ select net.http_post(
    url := 'https://agabxkqmhuzkvorxopkw.supabase.co/functions/v1/kinderagenda-schoolcheck', headers := %s, body := '{"limit":5,"staleDays":90}'::jsonb); $c$, hdr));
end $$;
