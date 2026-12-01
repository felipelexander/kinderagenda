-- Eltern-Check: Zahlen erscheinen direkt, freie Tipps erst nach Freigabe per E-Mail-Link.
alter table kinderagenda.parent_checks add column if not exists ip_hash text;
alter table kinderagenda.parent_checks add column if not exists tip_status text not null default 'none'
  check (tip_status in ('none','review','approved','rejected'));
alter table kinderagenda.parent_checks add column if not exists tip_public text;   -- erst nach Freigabe gesetzt
alter table kinderagenda.parent_checks add column if not exists name_public text;  -- Name erst mit dem freigegebenen Tipp
alter table kinderagenda.parent_checks add column if not exists decision_token text unique;
create index if not exists parent_checks_ip on kinderagenda.parent_checks (ip_hash, created_at);

-- öffentlich: Tipp und Name nur in der freigegebenen Fassung (tip_public, name_public), nie tip, E-Mail oder IP
revoke select on kinderagenda.parent_checks from anon, authenticated;
grant select (id, attraction_id, hike_id, child_ages, rating, stayed_minutes, stroller_ok, rain_ok, tip_public, name_public, lang, status, created_at)
  on kinderagenda.parent_checks to anon, authenticated;
