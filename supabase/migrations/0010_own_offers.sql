-- Eigene Angebote (Family Hostel, friLingue-Daycamps) sichtbar kennzeichnen.
alter table kinderagenda.events add column if not exists own_offer boolean not null default false;

insert into kinderagenda.sources (name, kind, url, region, languages, active, trusted, public_label, robots_checked_at, notes)
select 'Family Hostel (eigenes Angebot)', 'own_db', 'https://family-hostel.ch/chapters', 'CH', '{de}', true, true,
       'Eigenes Angebot: Family Hostel', now(),
       'Familienwochen und friLingue-Daycamps aus public.festivals (öffentlich lesbar, wie auf family-hostel.ch). Nur lesen, nie schreiben.'
where not exists (select 1 from kinderagenda.sources where name = 'Family Hostel (eigenes Angebot)');

-- wöchentlich übernehmen: Montag 04:41 UTC
do $$
declare j record;
begin
  for j in select jobid from cron.job where jobname = 'kinderagenda-own' loop
    perform cron.unschedule(j.jobid);
  end loop;
  perform cron.schedule('kinderagenda-own', '41 4 * * 1', $c$ select net.http_post(
    url := 'https://agabxkqmhuzkvorxopkw.supabase.co/functions/v1/kinderagenda-own',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'kinderagenda_cron_secret')),
    body := '{}'::jsonb); $c$);
end $$;
