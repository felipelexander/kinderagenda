-- kinderagenda: Grundschema, ganze Schweiz, Sprachen de/fr/it/en.
-- Liegt im gemeinsamen Supabase-Projekt spark.connect.app, aber in einem eigenen
-- Schema `kinderagenda`: keine Tabelle in `public`, nichts Bestehendes wird berührt.
-- Grundsatz: ein unbekannter Wert bleibt NULL, nie 0 oder geraten.

create schema if not exists kinderagenda;

-- Orte (Gemeinden/Städte) mit Namen und URL-Slug pro Sprache
create table kinderagenda.places (
  id          uuid primary key default gen_random_uuid(),
  canton      text not null check (canton ~ '^[A-Z]{2}$'),  -- 'FR'
  name_de     text not null,
  name_fr     text not null,
  name_it     text not null,
  name_en     text not null,
  slug_de     text not null unique,          -- /freiburg
  slug_fr     text not null unique,          -- /fr/fribourg
  slug_it     text not null unique,          -- /it/friburgo
  slug_en     text not null unique,          -- /en/fribourg
  created_at  timestamptz not null default now()
);

-- Kategorien (Museum, Sport, Workshop, Markt, Sprachcamp, …)
create table kinderagenda.categories (
  id       uuid primary key default gen_random_uuid(),
  key      text not null unique,             -- 'museum'
  name_de  text not null,
  name_fr  text not null,
  name_it  text not null,
  name_en  text not null
);

-- Quellen, aus denen Events kommen
create type kinderagenda.source_kind as enum ('ical', 'rss', 'webpage', 'manual', 'own_db');

create table kinderagenda.sources (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  kind              kinderagenda.source_kind not null,
  url               text not null,
  place_id          uuid references kinderagenda.places(id),
  trusted           boolean not null default false,  -- bekannte Quelle: plausible Einträge gehen direkt online
  robots_checked_at timestamptz,                     -- robots.txt / Nutzungsbedingungen geprüft
  active            boolean not null default true,
  last_fetched_at   timestamptz,
  last_event_count  integer,                         -- für den Wochenbericht
  last_error        text,
  created_at        timestamptz not null default now()
);

create type kinderagenda.event_status as enum ('draft', 'review', 'published', 'rejected');

create table kinderagenda.events (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique,             -- /event/<slug>, sprachunabhängig
  status           kinderagenda.event_status not null default 'review',
  source_id        uuid references kinderagenda.sources(id),
  source_url       text not null,                    -- jedes Event verlinkt auf seine Quelle
  dedupe_key       text unique,                      -- gleiches Event aus zwei Quellen → ein Eintrag
  title            text not null,                    -- Originaltitel
  lang             text not null check (lang in ('de', 'fr', 'it', 'en')),
  summary_de       text,                             -- eigene Kurzbeschreibung, keine Kopie;
  summary_fr       text,                             -- ohne Text in einer Sprache gibt es dort keine Seite
  summary_it       text,
  summary_en       text,
  starts_at        timestamptz not null,
  ends_at          timestamptz,
  all_day          boolean not null default false,
  place_id         uuid references kinderagenda.places(id),
  venue_name       text,
  address          text,
  age_min          smallint check (age_min between 0 and 18),
  age_max          smallint check (age_max between 0 and 18),
  price_chf        numeric(8,2),                     -- NULL = unbekannt, 0 nur wenn ausdrücklich gratis
  price_note       text,
  registration_url text,
  organizer_name   text,
  review_reason    text,                             -- warum ein Mensch draufschauen soll
  extracted_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at),
  check (age_min is null or age_max is null or age_min <= age_max)
);

create index events_published_start on kinderagenda.events (starts_at) where status = 'published';
create index events_place on kinderagenda.events (place_id);

create table kinderagenda.event_categories (
  event_id    uuid not null references kinderagenda.events(id) on delete cascade,
  category_id uuid not null references kinderagenda.categories(id) on delete cascade,
  primary key (event_id, category_id)
);

-- RLS: Besucher (anon) lesen nur Veröffentlichtes; schreiben tut nur der Service-Key (Edge Functions).
alter table kinderagenda.places           enable row level security;
alter table kinderagenda.categories       enable row level security;
alter table kinderagenda.sources          enable row level security;
alter table kinderagenda.events           enable row level security;
alter table kinderagenda.event_categories enable row level security;

create policy "public read places" on kinderagenda.places for select to anon, authenticated using (true);
create policy "public read categories" on kinderagenda.categories for select to anon, authenticated using (true);
create policy "public read published events" on kinderagenda.events
  for select to anon, authenticated using (status = 'published');
create policy "public read categories of published events" on kinderagenda.event_categories
  for select to anon, authenticated
  using (exists (select 1 from kinderagenda.events e where e.id = event_id and e.status = 'published'));
-- sources: keine Policy → für anon unsichtbar.

-- Rechte auf das Schema: anon/authenticated lesen (RLS filtert), service_role schreibt.
grant usage on schema kinderagenda to anon, authenticated, service_role;
grant select on all tables in schema kinderagenda to anon, authenticated;
grant all on all tables in schema kinderagenda to service_role;
alter default privileges in schema kinderagenda grant select on tables to anon, authenticated;
alter default privileges in schema kinderagenda grant all on tables to service_role;

-- Grunddaten: Kantonshauptorte und einige grosse Orte. Weitere Orte kommen mit den Quellen dazu.
insert into kinderagenda.places (canton, name_de, name_fr, name_it, name_en, slug_de, slug_fr, slug_it, slug_en) values
  ('ZH', 'Zürich', 'Zurich', 'Zurigo', 'Zurich', 'zuerich', 'zurich', 'zurigo', 'zurich'),
  ('BE', 'Bern', 'Berne', 'Berna', 'Bern', 'bern', 'berne', 'berna', 'bern'),
  ('LU', 'Luzern', 'Lucerne', 'Lucerna', 'Lucerne', 'luzern', 'lucerne', 'lucerna', 'lucerne'),
  ('UR', 'Altdorf', 'Altdorf', 'Altdorf', 'Altdorf', 'altdorf', 'altdorf', 'altdorf', 'altdorf'),
  ('SZ', 'Schwyz', 'Schwytz', 'Svitto', 'Schwyz', 'schwyz', 'schwytz', 'svitto', 'schwyz'),
  ('OW', 'Sarnen', 'Sarnen', 'Sarnen', 'Sarnen', 'sarnen', 'sarnen', 'sarnen', 'sarnen'),
  ('NW', 'Stans', 'Stans', 'Stans', 'Stans', 'stans', 'stans', 'stans', 'stans'),
  ('GL', 'Glarus', 'Glaris', 'Glarona', 'Glarus', 'glarus', 'glaris', 'glarona', 'glarus'),
  ('ZG', 'Zug', 'Zoug', 'Zugo', 'Zug', 'zug', 'zoug', 'zugo', 'zug'),
  ('FR', 'Freiburg', 'Fribourg', 'Friburgo', 'Fribourg', 'freiburg', 'fribourg', 'friburgo', 'fribourg'),
  ('SO', 'Solothurn', 'Soleure', 'Soletta', 'Solothurn', 'solothurn', 'soleure', 'soletta', 'solothurn'),
  ('BS', 'Basel', 'Bâle', 'Basilea', 'Basel', 'basel', 'bale', 'basilea', 'basel'),
  ('BL', 'Liestal', 'Liestal', 'Liestal', 'Liestal', 'liestal', 'liestal', 'liestal', 'liestal'),
  ('SH', 'Schaffhausen', 'Schaffhouse', 'Sciaffusa', 'Schaffhausen', 'schaffhausen', 'schaffhouse', 'sciaffusa', 'schaffhausen'),
  ('AR', 'Herisau', 'Herisau', 'Herisau', 'Herisau', 'herisau', 'herisau', 'herisau', 'herisau'),
  ('AI', 'Appenzell', 'Appenzell', 'Appenzello', 'Appenzell', 'appenzell', 'appenzell', 'appenzello', 'appenzell'),
  ('SG', 'St. Gallen', 'Saint-Gall', 'San Gallo', 'St. Gallen', 'st-gallen', 'saint-gall', 'san-gallo', 'st-gallen'),
  ('GR', 'Chur', 'Coire', 'Coira', 'Chur', 'chur', 'coire', 'coira', 'chur'),
  ('AG', 'Aarau', 'Aarau', 'Aarau', 'Aarau', 'aarau', 'aarau', 'aarau', 'aarau'),
  ('TG', 'Frauenfeld', 'Frauenfeld', 'Frauenfeld', 'Frauenfeld', 'frauenfeld', 'frauenfeld', 'frauenfeld', 'frauenfeld'),
  ('TI', 'Bellinzona', 'Bellinzone', 'Bellinzona', 'Bellinzona', 'bellinzona', 'bellinzone', 'bellinzona', 'bellinzona'),
  ('VD', 'Lausanne', 'Lausanne', 'Losanna', 'Lausanne', 'lausanne', 'lausanne', 'losanna', 'lausanne'),
  ('VS', 'Sitten', 'Sion', 'Sion', 'Sion', 'sitten', 'sion', 'sion', 'sion'),
  ('NE', 'Neuenburg', 'Neuchâtel', 'Neuchâtel', 'Neuchâtel', 'neuenburg', 'neuchatel', 'neuchatel', 'neuchatel'),
  ('GE', 'Genf', 'Genève', 'Ginevra', 'Geneva', 'genf', 'geneve', 'ginevra', 'geneva'),
  ('JU', 'Delsberg', 'Delémont', 'Delémont', 'Delémont', 'delsberg', 'delemont', 'delemont', 'delemont'),
  ('ZH', 'Winterthur', 'Winterthour', 'Winterthur', 'Winterthur', 'winterthur', 'winterthour', 'winterthur', 'winterthur'),
  ('TI', 'Lugano', 'Lugano', 'Lugano', 'Lugano', 'lugano', 'lugano', 'lugano', 'lugano'),
  ('BE', 'Biel', 'Bienne', 'Bienne', 'Biel/Bienne', 'biel', 'bienne', 'bienne', 'biel-bienne'),
  ('FR', 'Murten', 'Morat', 'Morat', 'Murten', 'murten', 'morat', 'morat', 'murten'),
  ('FR', 'Bulle', 'Bulle', 'Bulle', 'Bulle', 'bulle', 'bulle', 'bulle', 'bulle'),
  ('FR', 'Düdingen', 'Guin', 'Guin', 'Düdingen', 'duedingen', 'guin', 'guin', 'duedingen'),
  ('FR', 'Estavayer', 'Estavayer', 'Estavayer', 'Estavayer', 'estavayer', 'estavayer', 'estavayer', 'estavayer');

insert into kinderagenda.categories (key, name_de, name_fr, name_it, name_en) values
  ('museum',     'Museum',      'Musée',              'Museo',               'Museum'),
  ('workshop',   'Workshop',    'Atelier',            'Laboratorio',         'Workshop'),
  ('sport',      'Sport',       'Sport',              'Sport',               'Sport'),
  ('theater',    'Theater',     'Théâtre',            'Teatro',              'Theatre'),
  ('markt',      'Markt',       'Marché',             'Mercato',             'Market'),
  ('ferienpass', 'Ferienpass',  'Passeport vacances', 'Passaporto vacanze',  'Holiday pass'),
  ('sprachcamp', 'Sprachcamp',  'Camp linguistique',  'Campo linguistico',   'Language camp');
