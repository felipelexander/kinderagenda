-- Ausflugsziele für Kinder (Museen, Zoos, Science Center …): ganzjährig, nur stabile, belegte Angaben.
-- Preise und Öffnungszeiten ändern sich oft: wir speichern sie nicht, sondern verlinken die offizielle Seite.
create table if not exists kinderagenda.attractions (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  name          text not null,
  kind          text not null check (kind in ('museum','science','zoo','castle','experience','farm','bath','indoor','nature')),
  canton        text not null,
  locality      text not null,
  address       text,
  lat           double precision,
  lon           double precision,
  website       text,
  wikidata_id   text,
  age_min       integer,           -- nur wenn die Quelle es nennt
  age_max       integer,
  rain_ok       boolean,           -- grösstenteils drinnen
  stroller_ok   boolean,
  duration_hint text,              -- z. B. „halber Tag“, nur aus Quelle
  highlights    text[] not null default '{}',
  highlights_fr text[] not null default '{}',
  highlights_it text[] not null default '{}',
  highlights_en text[] not null default '{}',
  summary_de text, summary_fr text, summary_it text, summary_en text,
  source_urls   text[] not null default '{}',
  evidence      jsonb,
  status        text not null default 'review' check (status in ('review','published','rejected')),
  verified_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
alter table kinderagenda.attractions enable row level security;
create policy "public read published attractions" on kinderagenda.attractions
  for select to anon, authenticated using (status = 'published');
grant select on kinderagenda.attractions to anon, authenticated;
grant all on kinderagenda.attractions to service_role;
create index if not exists attractions_place on kinderagenda.attractions (canton, kind) where status = 'published';

-- Termine einem Ausflugsziel zuordnen (Workshop im Technorama erscheint auf der Technorama-Seite)
alter table kinderagenda.events add column if not exists attraction_id uuid references kinderagenda.attractions(id) on delete set null;
create index if not exists events_attraction on kinderagenda.events (attraction_id) where attraction_id is not null;

-- Eltern-Check (später im UI): kurze Rückmeldung nach dem Besuch. Nur service_role schreibt (über Edge Function).
create table if not exists kinderagenda.parent_checks (
  id             uuid primary key default gen_random_uuid(),
  attraction_id  uuid references kinderagenda.attractions(id) on delete cascade,
  hike_id        uuid references kinderagenda.hikes(id) on delete cascade,
  child_ages     integer[] not null default '{}',
  rating         integer check (rating between 1 and 5),
  stayed_minutes integer,
  stroller_ok    boolean,
  rain_ok        boolean,
  tip            text,
  lang           text check (lang in ('de','fr','it','en')),
  contact_email  text,              -- für Belohnung (3 Nächte für 2), nie öffentlich
  display_name   text,              -- „Familie Meier“, optional öffentlich
  status         text not null default 'review' check (status in ('review','published','rejected')),
  created_at     timestamptz not null default now(),
  check (num_nonnulls(attraction_id, hike_id) = 1)
);
alter table kinderagenda.parent_checks enable row level security;
revoke all on kinderagenda.parent_checks from anon, authenticated;
grant all on kinderagenda.parent_checks to service_role;
-- öffentlich: nur freigegebene Checks, und nur Spalten ohne E-Mail (Spaltenrechte statt View)
create policy "public read published checks" on kinderagenda.parent_checks
  for select to anon, authenticated using (status = 'published');
grant select (id, attraction_id, hike_id, child_ages, rating, stayed_minutes, stroller_ok, rain_ok, tip, lang, display_name, created_at)
  on kinderagenda.parent_checks to anon, authenticated;
