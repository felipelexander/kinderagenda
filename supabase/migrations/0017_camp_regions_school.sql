-- 0017: Lager-Regionen und Schulangaben (10.12.2026, Philipp: nur für die Orte, wo wir eigene Häuser haben)
--
-- camp_regions: die Regionen unserer Gruppenhäuser. Schoolweeks zeigt pro Region ein Klassenlager-Programm
-- aus den geprüften Ausflugszielen und Wanderungen im Umkreis. Camp Schwarzsee und Camp Estavayer gehören
-- bewusst nicht dazu (werden nie verkauft).
--
-- attractions.school_info: Angaben für Schulklassen, nur für Ziele in diesen Regionen, gleiche Regel wie überall:
-- nur was wörtlich auf der offiziellen Seite steht. Aufbau (alle Felder optional):
--   { checked_at, source, offer: bool, price: text, price_quote, booking_required: bool, booking_quote,
--     program_de, program_fr, program_quote }

create table if not exists kinderagenda.camp_regions (
  key          text primary key,
  name_de      text not null,
  name_fr      text not null,
  lat          double precision not null,
  lon          double precision not null,
  radius_km    integer not null default 30,
  venue_slugs  text[] not null default '{}',   -- public.venues.slug der Häuser in der Region
  sort         integer not null default 0
);
alter table kinderagenda.camp_regions enable row level security;
create policy "public read camp regions" on kinderagenda.camp_regions for select to anon, authenticated using (true);
grant select on kinderagenda.camp_regions to anon, authenticated;

insert into kinderagenda.camp_regions (key, name_de, name_fr, lat, lon, radius_km, venue_slugs, sort) values
  ('glarnerland', 'Glarnerland (Braunwald)', 'Glaris (Braunwald)', 46.9410, 8.9990, 30, '{coliving-adrenalin-braunwald}', 1),
  ('grand-st-bernard', 'Grosser St. Bernhard (Bourg-Saint-Pierre, Liddes)', 'Pays du Saint-Bernard (Bourg-Saint-Pierre, Liddes)', 45.9500, 7.2080, 30,
     '{coliving-petit-velan,rue-des-combins,coliving---relais-de-dranse,swissalps-coliving}', 2),
  ('obersimmental', 'Obersimmental (St. Stephan)', 'Haut-Simmental (St. Stephan)', 46.5080, 7.3980, 30, '{ferienlager-campogrande}', 3),
  ('nendaz', 'Nendaz und 4 Vallées (Siviez)', 'Nendaz et 4 Vallées (Siviez)', 46.1530, 7.3130, 30, '{les-louerettes}', 4)
on conflict (key) do nothing;

alter table kinderagenda.attractions add column if not exists school_info jsonb;
