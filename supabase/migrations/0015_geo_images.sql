-- Karte und Fotos: Koordinaten für Termine und Wanderungen, Bilder (Wikimedia Commons) für Ausflugsziele.
alter table kinderagenda.events add column if not exists lat double precision;
alter table kinderagenda.events add column if not exists lon double precision;
alter table kinderagenda.hikes  add column if not exists lat double precision;   -- Startpunkt
alter table kinderagenda.hikes  add column if not exists lon double precision;
alter table kinderagenda.attractions add column if not exists geo_source text;    -- wikidata | swisstopo
alter table kinderagenda.events add column if not exists geo_source text;
alter table kinderagenda.hikes  add column if not exists geo_source text;
-- Foto nur mit Lizenz und Urheber (Pflicht bei Commons)
alter table kinderagenda.attractions add column if not exists image_url text;
alter table kinderagenda.attractions add column if not exists image_page text;     -- Commons-Dateiseite
alter table kinderagenda.attractions add column if not exists image_author text;
alter table kinderagenda.attractions add column if not exists image_license text;
alter table kinderagenda.attractions add column if not exists image_license_url text;
alter table kinderagenda.attractions add column if not exists enriched_at timestamptz;
alter table kinderagenda.hikes add column if not exists enriched_at timestamptz;
alter table kinderagenda.events add column if not exists enriched_at timestamptz;
