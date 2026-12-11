-- 11.12.2026 (Philipp: „Mach alle 1 bis 5“): Spielplätze, Feuerstellen, Bäder, Skateparks und Pumptracks aus
-- OpenStreetMap (ODbL, Quellenangabe «© OpenStreetMap-Mitwirkende») und Geburtstagsangebote der Ausflugsziele.
-- Additiv: neue Tabelle, neue Spalten im eigenen Schema kinderagenda.

create table if not exists kinderagenda.osm_places (
  id text primary key,                 -- 'node/123', 'way/456', 'relation/789'
  kind text not null check (kind in ('playground','adventure_playground','firepit','swim_outdoor','swim_indoor','water_park','skatepark','pumptrack')),
  name text,                           -- NULL, wenn OSM keinen Namen hat
  lat double precision not null,
  lon double precision not null,
  canton text not null,
  municipality text,                   -- Gemeinde von swisstopo (kinderagenda-osm locate)
  tags jsonb not null default '{}',    -- nur ausgewählte Tags: access, fee, covered, wheelchair, website, opening_hours, operator, surface, min_age, max_age
  located_at timestamptz,
  seen_at timestamptz not null default now(),   -- zuletzt in OSM gesehen; was länger fehlt, wird inaktiv
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists osm_places_canton_kind on kinderagenda.osm_places (canton, kind) where active;
create index if not exists osm_places_unlocated on kinderagenda.osm_places (located_at) where located_at is null;
alter table kinderagenda.osm_places enable row level security;
revoke all on kinderagenda.osm_places from anon, authenticated;
grant select (id, kind, name, lat, lon, canton, municipality, tags, active) on kinderagenda.osm_places to anon;
grant all on kinderagenda.osm_places to service_role;
create policy osm_places_public on kinderagenda.osm_places for select to anon using (active);

-- Geburtstagsangebot eines Ausflugsziels (kinderagenda-birthdaycheck). Nur mit wörtlichem Zitat der offiziellen Seite.
alter table kinderagenda.attractions add column if not exists birthday_info jsonb;
alter table kinderagenda.attractions add column if not exists birthday_checked_at timestamptz;
grant select (birthday_info) on kinderagenda.attractions to anon;

-- OSM täglich 3 Kantone im Wechsel neu laden (03:17 UTC, jeder Kanton alle 9 Tage), täglich Gemeinden nachtragen; Geburtstage täglich 15 Ziele.
do $$
declare hdr text := $h$jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'kinderagenda_cron_secret'))$h$;
begin
  perform cron.schedule('kinderagenda-osm-load', '17 3 * * *', format($c$ select net.http_post(
    url := 'https://agabxkqmhuzkvorxopkw.supabase.co/functions/v1/kinderagenda-osm', headers := %s, body := '{"action":"load"}'::jsonb, timeout_milliseconds := 300000); $c$, hdr));
  perform cron.schedule('kinderagenda-osm-locate', '47 3 * * *', format($c$ select net.http_post(
    url := 'https://agabxkqmhuzkvorxopkw.supabase.co/functions/v1/kinderagenda-osm', headers := %s, body := '{"action":"locate","limit":1500}'::jsonb, timeout_milliseconds := 300000); $c$, hdr));
  perform cron.schedule('kinderagenda-birthdaycheck', '29 6 * * *', format($c$ select net.http_post(
    url := 'https://agabxkqmhuzkvorxopkw.supabase.co/functions/v1/kinderagenda-birthdaycheck', headers := %s, body := '{"limit":15}'::jsonb); $c$, hdr));
end $$;
