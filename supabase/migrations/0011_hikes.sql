-- Kinderwanderungen: ganzjährige Routen statt Termine. Nur belegte Zahlen, sonst NULL.
create table if not exists kinderagenda.hikes (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique,
  name            text not null,
  canton          text not null,
  locality        text not null,            -- Ort für URL und Filter (Braunwald, Liddes …)
  start_point     text,
  end_point       text,                     -- NULL oder 'Rundweg'
  transport_stop  text,                     -- nächste ÖV-Haltestelle
  distance_km     numeric(6,2),
  ascent_m        integer,
  descent_m       integer,
  duration_min    integer,
  min_age         integer,                  -- nur wenn die Quelle es nennt
  stroller_ok     boolean,
  season          text,
  highlights      text[] not null default '{}',
  summary_de text, summary_fr text, summary_it text, summary_en text,
  source_urls     text[] not null default '{}',
  evidence        jsonb,                    -- wörtliche Belege je Zahl
  stay_venue      text,                     -- eigenes Haus in der Nähe (Anzeige-Name)
  stay_url        text,
  submitted_by    uuid references kinderagenda.submissions(id) on delete set null,
  status          text not null default 'review' check (status in ('review','published','rejected')),
  verified_at     timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
alter table kinderagenda.hikes enable row level security;
create policy "public read published hikes" on kinderagenda.hikes
  for select to anon, authenticated using (status = 'published');
grant select on kinderagenda.hikes to anon, authenticated;
grant all on kinderagenda.hikes to service_role;
create index if not exists hikes_place on kinderagenda.hikes (canton, locality) where status = 'published';

-- Höhepunkte in allen Sprachen (DE in highlights)
alter table kinderagenda.hikes add column if not exists highlights_fr text[] not null default '{}';
alter table kinderagenda.hikes add column if not exists highlights_it text[] not null default '{}';
alter table kinderagenda.hikes add column if not exists highlights_en text[] not null default '{}';
