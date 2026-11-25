-- kinderagenda: Grundschema für den Pilot im Kanton Freiburg.
-- Eigenes Supabase-Projekt, nicht die AccoHub-Datenbank.
-- Grundsatz: ein unbekannter Wert bleibt NULL, nie 0 oder geraten.

create extension if not exists pgcrypto;

-- Orte (Gemeinden/Städte) mit Namen und URL-Slug pro Sprache
create table places (
  id          uuid primary key default gen_random_uuid(),
  canton      text not null,                 -- 'FR'
  name_de     text not null,
  name_fr     text not null,
  slug_de     text not null unique,          -- /freiburg
  slug_fr     text not null unique,          -- /fr/fribourg
  created_at  timestamptz not null default now()
);

-- Kategorien (Museum, Sport, Workshop, Markt, Sprachcamp, …)
create table categories (
  id       uuid primary key default gen_random_uuid(),
  key      text not null unique,             -- 'museum'
  name_de  text not null,
  name_fr  text not null
);

-- Quellen, aus denen Events kommen
create type source_kind as enum ('ical', 'rss', 'webpage', 'manual', 'own_db');

create table sources (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  kind              source_kind not null,
  url               text not null,
  place_id          uuid references places(id),
  trusted           boolean not null default false,  -- bekannte Quelle: plausible Einträge gehen direkt online
  robots_checked_at timestamptz,                     -- robots.txt / Nutzungsbedingungen geprüft
  active            boolean not null default true,
  last_fetched_at   timestamptz,
  last_event_count  integer,                         -- für den Wochenbericht
  last_error        text,
  created_at        timestamptz not null default now()
);

create type event_status as enum ('draft', 'review', 'published', 'rejected');

create table events (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique,             -- /event/<slug>, sprachunabhängig
  status           event_status not null default 'review',
  source_id        uuid references sources(id),
  source_url       text not null,                    -- jedes Event verlinkt auf seine Quelle
  dedupe_key       text unique,                      -- gleiches Event aus zwei Quellen → ein Eintrag
  title            text not null,                    -- Originaltitel
  lang             text not null check (lang in ('de', 'fr', 'it', 'en')),
  summary_de       text,                             -- eigene Kurzbeschreibung, keine Kopie
  summary_fr       text,
  starts_at        timestamptz not null,
  ends_at          timestamptz,
  all_day          boolean not null default false,
  place_id         uuid references places(id),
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

create index events_published_start on events (starts_at) where status = 'published';
create index events_place on events (place_id);

create table event_categories (
  event_id    uuid not null references events(id) on delete cascade,
  category_id uuid not null references categories(id) on delete cascade,
  primary key (event_id, category_id)
);

-- RLS: Besucher (anon) lesen nur Veröffentlichtes; schreiben tut nur der Service-Key (Edge Functions).
alter table places           enable row level security;
alter table categories       enable row level security;
alter table sources          enable row level security;
alter table events           enable row level security;
alter table event_categories enable row level security;

create policy "public read places"     on places     for select to anon, authenticated using (true);
create policy "public read categories" on categories for select to anon, authenticated using (true);
create policy "public read published events" on events
  for select to anon, authenticated using (status = 'published');
create policy "public read categories of published events" on event_categories
  for select to anon, authenticated
  using (exists (select 1 from events e where e.id = event_id and e.status = 'published'));
-- sources: keine Policy → für anon unsichtbar.

-- Grunddaten Pilot Kanton Freiburg
insert into places (canton, name_de, name_fr, slug_de, slug_fr) values
  ('FR', 'Freiburg',    'Fribourg',    'freiburg',    'fribourg'),
  ('FR', 'Murten',      'Morat',       'murten',      'morat'),
  ('FR', 'Bulle',       'Bulle',       'bulle',       'bulle'),
  ('FR', 'Düdingen',    'Guin',        'duedingen',   'guin'),
  ('FR', 'Estavayer',   'Estavayer',   'estavayer',   'estavayer');

insert into categories (key, name_de, name_fr) values
  ('museum',     'Museum',      'Musée'),
  ('workshop',   'Workshop',    'Atelier'),
  ('sport',      'Sport',       'Sport'),
  ('theater',    'Theater',     'Théâtre'),
  ('markt',      'Markt',       'Marché'),
  ('ferienpass', 'Ferienpass',  'Passeport vacances'),
  ('sprachcamp', 'Sprachcamp',  'Camp linguistique');
