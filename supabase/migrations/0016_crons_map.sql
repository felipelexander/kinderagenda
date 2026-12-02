-- Karte/Fotos und Kinderwanderungen laufend nachführen.
-- kinderagenda-enrich: wöchentlich (Mi 04:41 UTC, nach den Termin-Läufen Mo/Di), ohne KI – Koordinaten für neue Termine/Wanderungen, Fotos für neue Ausflugsziele.
-- kinderagenda-hikecheck: täglich 2 Wanderungen prüfen (≈ 0.15 USD/Tag), damit das KI-Monatsbudget für die Termine reicht.
-- kinderagenda-attractions: von 6 auf 3 pro Tag (gleicher Grund).
do $$
declare hdr text := $h$jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'kinderagenda_cron_secret'))$h$;
begin
  perform cron.schedule('kinderagenda-enrich', '41 4 * * 3', format($c$ select net.http_post(
    url := 'https://agabxkqmhuzkvorxopkw.supabase.co/functions/v1/kinderagenda-enrich', headers := %s, body := '{"what":"all"}'::jsonb); $c$, hdr));
  perform cron.schedule('kinderagenda-hikecheck', '27 6 * * *', format($c$ select net.http_post(
    url := 'https://agabxkqmhuzkvorxopkw.supabase.co/functions/v1/kinderagenda-hikecheck', headers := %s, body := '{"limit":2}'::jsonb); $c$, hdr));
  perform cron.schedule('kinderagenda-attractions', '13 5 * * *', format($c$ select net.http_post(
    url := 'https://agabxkqmhuzkvorxopkw.supabase.co/functions/v1/kinderagenda-attractions', headers := %s, body := '{"limit":3}'::jsonb); $c$, hdr));
end $$;
