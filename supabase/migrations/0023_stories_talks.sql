-- Eltern-Berichte und Gesprächsrunden (Philipp, 11.12.2026). Beide versteckt hinter eigenen Schaltern.
--
-- Berichte: Eltern schreiben über einen eigenen Ausflug. KI prüft vor, veröffentlicht wird NUR nach Philipps Klick.
--   Freigegebene Berichte werden beim täglichen Neubau zu eigenen Seiten (/berichte/<slug> usw.).
--   Öffentlich lesbar (anon, für den Build) sind nur freigegebene Berichte und nur diese Spalten – keine Konto-ID.
--   Belohnung: reward_status 'due' beim ersten freigegebenen Bericht eines Kontos im Kalenderjahr. Der Gutschein
--   (30 % Family Hostel) wird von Hand ausgestellt, bis Philipp das Rabattprogramm im Hub bestätigt.
-- Gesprächsrunden: Beitragsart 'talk' in posts; Video über Jitsi (meet.jit.si, kein eigener Server).
--   Den Link sehen nur Angemeldete der Runde, ab 15 Minuten vor Beginn.

insert into kinderagenda.feature_flags (key, phase, label, needs) values
  ('stories', 2, 'Eltern-Berichte (mit Freigabe und Gutschein)', 'login'),
  ('talks',   3, 'Online-Gesprächsrunden unter Eltern (Jitsi)', 'login')
on conflict (key) do nothing;

create table if not exists kinderagenda.stories (
  id uuid primary key,
  slug text not null unique,
  account_id uuid not null references kinderagenda.accounts(id) on delete cascade,
  lang text not null check (lang in ('de','fr','it','en')),
  title text not null,
  body text not null,
  canton text,
  attraction_id uuid references kinderagenda.attractions(id) on delete set null,
  hike_id uuid references kinderagenda.hikes(id) on delete set null,
  author_label text not null,               -- Anzeigename zum Zeitpunkt der Freigabe, nie die E-Mail
  status text not null default 'review' check (status in ('review','published','rejected','removed')),
  moderation jsonb,
  reward_status text not null default 'none' check (reward_status in ('none','due','sent')),
  created_at timestamptz not null default now(),
  published_at timestamptz
);
create index if not exists stories_account on kinderagenda.stories (account_id, created_at desc);
alter table kinderagenda.stories enable row level security;
revoke all on kinderagenda.stories from anon, authenticated;
grant all on kinderagenda.stories to service_role;
grant select (id, slug, lang, title, body, canton, attraction_id, hike_id, author_label, status, published_at)
  on kinderagenda.stories to anon;
drop policy if exists stories_public_published on kinderagenda.stories;
create policy stories_public_published on kinderagenda.stories for select to anon using (status = 'published');

-- Gesprächsrunden als Beitragsart
alter table kinderagenda.posts drop constraint if exists posts_kind_check;
alter table kinderagenda.posts add constraint posts_kind_check check (kind in ('market','family_event','group','talk'));
alter table kinderagenda.posts add column if not exists room_url text;            -- nur für 'talk', nie öffentlich
alter table kinderagenda.posts add column if not exists max_participants smallint;

create table if not exists kinderagenda.talk_participants (
  post_id uuid not null references kinderagenda.posts(id) on delete cascade,
  account_id uuid not null references kinderagenda.accounts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, account_id)
);
alter table kinderagenda.talk_participants enable row level security;
revoke all on kinderagenda.talk_participants from anon, authenticated;
grant all on kinderagenda.talk_participants to service_role;
