-- Eltern-Konten und Gemeinschaft (Philipp, 11.12.2026: Phase 1–3, Funktionen versteckt bis zur Freischaltung, KI-Moderation).
--
-- Eigenes Login, NICHT auth.users: auth.users ist geteilt und hat sechs Trigger anderer Projekte
-- (Wallet, Affiliate, Admin-Liste …). Ein FamilyMap-Konto soll dort nichts auslösen.
-- Login per E-Mail-Code (kein Passwort). Codes und Sitzungen nur gehasht.
--
-- Zugriff ausschliesslich über die Edge Function kinderagenda-account (service_role).
-- Alle Tabellen: RLS an, keine Policies, keine Rechte für anon/authenticated.
-- Datensparsam: keine Kindernamen, keine Fotos, nur Geburtsjahre; E-Mail-Adressen werden nie öffentlich gezeigt.

-- Schalter: jede Funktion ist aus, bis Philipp sie freischaltet (Links in der Erinnerungsmail).
create table if not exists kinderagenda.feature_flags (
  key text primary key,
  enabled boolean not null default false,
  phase smallint not null,
  label text not null,
  needs text,                      -- Voraussetzung, z. B. „Absender familymap.ch bei Resend verifiziert“
  enabled_at timestamptz,
  updated_at timestamptz not null default now()
);
insert into kinderagenda.feature_flags (key, phase, label, needs) values
  ('login',        1, 'Eltern-Login (E-Mail-Code) und Profil', 'Absender familymap.ch bei Resend verifiziert'),
  ('watchlist',    1, 'Merkliste und Kalender-Abo', 'login'),
  ('reminders',    1, 'Erinnerung 2 Tage vor gemerkten Events', 'login'),
  ('weekly_mail',  1, 'Wochenmail: passende Ideen fürs Wochenende', 'login'),
  ('going',        2, '„Wer kommt mit?“ bei Events', 'login'),
  ('market',       2, 'Tauschbörse pro Region', 'login'),
  ('family_events',2, 'Familien organisieren Treffen', 'login'),
  ('messages',     2, 'Nachrichten zwischen Eltern (ohne E-Mail-Adresse)', 'login'),
  ('groups',       3, 'Gruppen nach Region und Thema', 'login')
on conflict (key) do nothing;

create table if not exists kinderagenda.accounts (
  id uuid primary key,
  email text not null,
  display_name text,                       -- frei gewählt, z. B. „Familie M.“; sonst „Familie aus <Kanton>“
  cantons text[] not null default '{}',
  child_birth_years int[] not null default '{}',
  lang text not null default 'de' check (lang in ('de','fr','it','en')),
  weekly_mail boolean not null default false,
  weekly_mail_consent_at timestamptz,
  offers_consent_at timestamptz,           -- spätere Newsletter mit eigenen Angeboten: eigene Einwilligung
  ical_token text not null unique,
  status text not null default 'active' check (status in ('active','blocked')),
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);
create unique index if not exists accounts_email on kinderagenda.accounts (lower(email));

create table if not exists kinderagenda.login_codes (
  id uuid primary key,
  email text not null,
  code_hash text not null,
  ip_hash text,
  attempts smallint not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz
);
create index if not exists login_codes_email on kinderagenda.login_codes (lower(email), created_at);
create index if not exists login_codes_ip on kinderagenda.login_codes (ip_hash, created_at);

create table if not exists kinderagenda.sessions (
  id uuid primary key,
  account_id uuid not null references kinderagenda.accounts(id) on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_seen_at timestamptz
);

-- Merkliste: Events, Ausflugsziele, Wanderungen. url = Pfad der Seite (vom Build), title zur Anzeige.
create table if not exists kinderagenda.favorites (
  account_id uuid not null references kinderagenda.accounts(id) on delete cascade,
  kind text not null check (kind in ('event','attraction','hike')),
  item_id uuid not null,
  title text not null,
  url text not null,
  created_at timestamptz not null default now(),
  reminded_at timestamptz,
  primary key (account_id, kind, item_id)
);

-- „Wer kommt mit?“: nur Zahlen sind öffentlich, wer kommt, sehen andere nur mit Anzeigename.
create table if not exists kinderagenda.going (
  account_id uuid not null references kinderagenda.accounts(id) on delete cascade,
  event_id uuid not null,
  show_name boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (account_id, event_id)
);
create index if not exists going_event on kinderagenda.going (event_id);

create table if not exists kinderagenda.groups (
  id uuid primary key,
  slug text not null unique,
  kind text not null check (kind in ('region','theme')),
  canton text,
  name_de text not null, name_fr text, name_it text, name_en text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists kinderagenda.group_members (
  group_id uuid not null references kinderagenda.groups(id) on delete cascade,
  account_id uuid not null references kinderagenda.accounts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (group_id, account_id)
);

-- Ein Beitrag: Tauschbörse-Inserat, Familien-Treffen oder Gruppenbeitrag. Jeder Text wird vor dem Veröffentlichen
-- von der KI geprüft (moderation). Unklare Fälle bleiben 'review' und kommen mit Freigabe-Link in die zentrale Inbox.
create table if not exists kinderagenda.posts (
  id uuid primary key,
  account_id uuid not null references kinderagenda.accounts(id) on delete cascade,
  kind text not null check (kind in ('market','family_event','group')),
  group_id uuid references kinderagenda.groups(id) on delete cascade,
  canton text,
  title text not null,
  body text not null,
  market_type text check (market_type in ('give','swap','sell','wanted')),
  price_chf numeric,                         -- nur wenn angegeben; sonst NULL
  starts_at timestamptz,
  place text,
  status text not null default 'review' check (status in ('review','published','rejected','removed')),
  moderation jsonb,
  decision_token text unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz
);
create index if not exists posts_list on kinderagenda.posts (kind, status, canton, created_at desc);

-- Nachrichten zwischen Eltern über die Plattform; die Gegenseite erfährt nie die E-Mail-Adresse.
create table if not exists kinderagenda.messages (
  id uuid primary key,
  post_id uuid references kinderagenda.posts(id) on delete set null,
  from_account uuid not null references kinderagenda.accounts(id) on delete cascade,
  to_account uuid not null references kinderagenda.accounts(id) on delete cascade,
  body text not null,
  status text not null default 'review' check (status in ('review','sent','rejected')),
  moderation jsonb,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists messages_to on kinderagenda.messages (to_account, created_at desc);
create index if not exists messages_from on kinderagenda.messages (from_account, created_at desc);

create table if not exists kinderagenda.reports (
  id uuid primary key,
  account_id uuid references kinderagenda.accounts(id) on delete set null,
  post_id uuid references kinderagenda.posts(id) on delete cascade,
  message_id uuid references kinderagenda.messages(id) on delete cascade,
  reason text,
  created_at timestamptz not null default now()
);

-- Versandprotokoll: verhindert doppelte Erinnerungen und Wochenmails.
create table if not exists kinderagenda.mail_log (
  account_id uuid references kinderagenda.accounts(id) on delete cascade,
  kind text not null,
  ref text not null,
  sent_at timestamptz not null default now(),
  primary key (account_id, kind, ref)
);
create table if not exists kinderagenda.admin_log (
  kind text not null,
  ref text not null,
  sent_at timestamptz not null default now(),
  primary key (kind, ref)
);

do $$
declare t text;
begin
  foreach t in array array['feature_flags','accounts','login_codes','sessions','favorites','going','groups','group_members','posts','messages','reports','mail_log','admin_log'] loop
    execute format('alter table kinderagenda.%I enable row level security', t);
    execute format('revoke all on kinderagenda.%I from anon, authenticated', t);
    execute format('grant all on kinderagenda.%I to service_role', t);
  end loop;
end $$;

-- Startgruppen: eine pro Kanton mit Inhalten wäre zu viel; Regionen, in denen FamilyMap viel hat, plus Themen.
insert into kinderagenda.groups (id, slug, kind, canton, name_de, name_fr, name_it, name_en) values
  (gen_random_uuid(), 'bern',        'region', 'BE', 'Familien in Bern', 'Familles à Berne', 'Famiglie a Berna', 'Families in Bern'),
  (gen_random_uuid(), 'zuerich',     'region', 'ZH', 'Familien in Zürich', 'Familles à Zurich', 'Famiglie a Zurigo', 'Families in Zurich'),
  (gen_random_uuid(), 'tessin',      'region', 'TI', 'Familien im Tessin', 'Familles au Tessin', 'Famiglie in Ticino', 'Families in Ticino'),
  (gen_random_uuid(), 'wallis',      'region', 'VS', 'Familien im Wallis', 'Familles en Valais', 'Famiglie in Vallese', 'Families in Valais'),
  (gen_random_uuid(), 'glarus',      'region', 'GL', 'Familien im Glarnerland', 'Familles à Glaris', 'Famiglie a Glarona', 'Families in Glarus'),
  (gen_random_uuid(), 'romandie',    'region', null, 'Familles en Suisse romande', 'Familles en Suisse romande', 'Famiglie in Romandia', 'Families in Romandy'),
  (gen_random_uuid(), 'wandern',     'theme',  null, 'Wandern mit Kindern', 'Randonner avec des enfants', 'Escursioni con bambini', 'Hiking with kids'),
  (gen_random_uuid(), 'kleinkinder', 'theme',  null, 'Mit Kleinkindern unterwegs', 'Sortir avec des tout-petits', 'In giro con i più piccoli', 'Out with toddlers'),
  (gen_random_uuid(), 'teenager',    'theme',  null, 'Teenager', 'Ados', 'Adolescenti', 'Teenagers'),
  (gen_random_uuid(), 'alleinerziehend', 'theme', null, 'Alleinerziehend', 'Familles monoparentales', 'Genitori single', 'Single parents'),
  (gen_random_uuid(), 'ferien',      'theme',  null, 'Familienferien in der Schweiz', 'Vacances en famille en Suisse', 'Vacanze in famiglia in Svizzera', 'Family holidays in Switzerland')
on conflict (slug) do nothing;
