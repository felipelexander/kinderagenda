-- 0026: Angaben für Tagescamps (daycamp.ch, 19.12.2026)
--
-- daycamp.ch liest dieselben Events wie familymap.ch und zeigt nur Tagescamps. Damit Eltern vergleichen
-- können, braucht es ein paar Angaben mehr. Gleiche Regel wie überall: NULL = unbekannt, nie raten.
--   camp_kind        'day' = Tagescamp ohne Übernachtung, 'overnight' = Lager mit Übernachtung, 'family' = mit Eltern.
--                    NULL = noch nicht eingeordnet (dann entscheidet der Titel, siehe src/lib/special.ts).
--   day_start/day_end  tägliche Betreuungszeit, z. B. 08:30–17:00
--   half_day         true = auch halbtags buchbar
--   lunch_included   true = Mittagessen inbegriffen, false = Lunch selber mitbringen
-- Alle Spalten sind neu und dürfen leer sein: bestehende Einträge und familymap.ch ändern sich nicht.

alter table kinderagenda.events add column if not exists camp_kind text
  check (camp_kind is null or camp_kind in ('day', 'overnight', 'family'));
alter table kinderagenda.events add column if not exists day_start time;
alter table kinderagenda.events add column if not exists day_end time;
alter table kinderagenda.events add column if not exists half_day boolean;
alter table kinderagenda.events add column if not exists lunch_included boolean;

create index if not exists events_day_camps on kinderagenda.events (starts_at)
  where status = 'published' and camp_kind = 'day';
