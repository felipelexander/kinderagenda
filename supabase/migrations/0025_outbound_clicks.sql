-- 12.12.2026: Klicks von FamilyMap zu den eigenen Angeboten (Family Hostel, Jugendsprachferien) zählen.
-- Nur Tageszähler pro Ziel und FamilyMap-Seite, keine Personendaten, keine IP.
-- Das Family Hostel misst selbst nichts (GA ist ein Platzhalter), deshalb zählt FamilyMap den Klick.

create table if not exists kinderagenda.outbound_clicks (
  day date not null,
  target text not null,      -- Host + Pfad des Ziels, z.B. family-hostel.ch/region-braunwald
  from_path text not null,   -- FamilyMap-Seite, z.B. /ferienlager
  n integer not null default 0,
  primary key (day, target, from_path)
);
alter table kinderagenda.outbound_clicks enable row level security;
-- keine Policies: lesen nur Service-Rolle / SQL, schreiben nur über count_click()

create or replace function kinderagenda.count_click(p_target text, p_from text)
returns void
language plpgsql
security definer
set search_path = kinderagenda, pg_temp
as $$
declare
  t text := lower(left(coalesce(p_target, ''), 200));
  f text := left(coalesce(p_from, ''), 200);
begin
  -- nur eigene Angebote zählen; alles andere wird still ignoriert
  if t !~ '^(www\.)?(family-hostel\.ch|jugendsprachferien\.ch)(/|$)' then return; end if;
  if f !~ '^/' then f := '/'; end if;
  insert into kinderagenda.outbound_clicks (day, target, from_path, n)
  values ((now() at time zone 'Europe/Zurich')::date, regexp_replace(t, '^www\.', ''), f, 1)
  on conflict (day, target, from_path) do update set n = kinderagenda.outbound_clicks.n + 1;
end $$;

revoke all on function kinderagenda.count_click(text, text) from public;
grant execute on function kinderagenda.count_click(text, text) to anon, authenticated;
