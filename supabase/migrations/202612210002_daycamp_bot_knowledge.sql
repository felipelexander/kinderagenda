-- daycamp.ch: Wissen für den Hub-Bot (Config c0a1b001-…-00000000000a, Philipp 21.12.2026: «Ja, ergänze Campy mit dem
-- Hub-Bot»). Pro Kanton die kommenden Daycamps (camp_kind = 'day', veröffentlicht) mit Datum, Ort, Alter, Preis und
-- Anmeldelink beim Anbieter; unbekannt bleibt weg. Gleiche Bauweise wie refresh_bot_knowledge() (0022), montags neu.
-- Freie Plätze stehen nie im Wissen. Teile höchstens ~2000 Zeichen: guest-chatbot liest pro Eintrag nur content.substring(0, 2000).

create or replace function kinderagenda.refresh_daycamp_bot_knowledge()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  bot constant uuid := 'c0a1b001-0000-4000-8000-00000000000a';
  n integer := 0;
begin
  create temp table _k (source_name text primary key, source_url text, content text) on commit drop;

  with c(code, slug, names) as (values ('AG','aargau','Aargau Argovie Argovia'),('AI','appenzell-innerrhoden','Appenzell Innerrhoden'),('AR','appenzell-ausserrhoden','Appenzell Ausserrhoden'),('BE','bern','Bern Berne Berna Biel Bienne Thun'),('BL','basel-landschaft','Basel-Landschaft Bâle-Campagne'),('BS','basel-stadt','Basel Bâle Basilea'),('FR','freiburg','Freiburg Fribourg Friburgo'),('GE','genf','Genf Genève Geneva Ginevra'),('GL','glarus','Glarus Glaris'),('GR','graubuenden','Graubünden Grisons Grigioni Chur'),('JU','jura','Jura Giura Delémont'),('LU','luzern','Luzern Lucerne Lucerna'),('NE','neuenburg','Neuenburg Neuchâtel'),('NW','nidwalden','Nidwalden Nidwald'),('OW','obwalden','Obwalden Obwald'),('SG','st-gallen','St. Gallen Saint-Gall San Gallo'),('SH','schaffhausen','Schaffhausen Schaffhouse'),('SO','solothurn','Solothurn Soleure Olten'),('SZ','schwyz','Schwyz Svitto'),('TG','thurgau','Thurgau Thurgovie Frauenfeld'),('TI','tessin','Tessin Ticino Lugano Locarno'),('UR','uri','Uri Altdorf'),('VD','waadt','Waadt Vaud Lausanne'),('VS','wallis','Wallis Valais Vallese Sion'),('ZG','zug','Zug Zoug'),('ZH','zuerich','Zürich Zurich Zurigo Winterthur')),
  camps as (
    select e.canton, e.starts_at, (nullif(trim(e.summary_de), '') is not null) as has_de,
      (e.organizer_name = 'MS Sports') as big,
      '• ' || to_char(e.starts_at at time zone 'Europe/Zurich', 'DD.MM.YYYY') ||
      coalesce('–' || nullif(to_char(e.ends_at at time zone 'Europe/Zurich', 'DD.MM.YYYY'), to_char(e.starts_at at time zone 'Europe/Zurich', 'DD.MM.YYYY')), '') ||
      ' · ' || e.title || coalesce(' (' || coalesce(e.locality, e.venue_name) || ')', '') ||
      coalesce(' · ' || e.organizer_name, '') ||
      coalesce(', Alter ' || e.age_min || coalesce('–' || e.age_max, '+'),
        ', ' || substring(e.summary_de from '^(Für Kinder .*?Klasse)'), ', Alter beim Anbieter prüfen') ||
      coalesce(', CHF ' || trim(to_char(e.price_chf, 'FM999990.##')), '') ||
      coalesce(', ' || to_char(e.day_start, 'HH24:MI') || '–' || to_char(e.day_end, 'HH24:MI') || ' Uhr', '') ||
      case when e.half_day and e.day_end <= '13:00' then ', halbtags' when e.half_day then ', auch halbtags' else '' end ||
      case when e.lunch_included then ', mit Mittagessen' when e.lunch_included = false then ', Lunch mitbringen' else '' end ||
      case when e.own_offer then ' [eigenes Angebot von daycamp.ch – beim Vorschlag dazusagen]' else '' end ||
      coalesce(' – Anmeldung: ' || coalesce(e.registration_url, e.source_url), '') as line
    from kinderagenda.events e
    where e.status = 'published' and e.camp_kind = 'day' and coalesce(e.ends_at, e.starts_at) >= now() and e.canton is not null
  ),
  numbered as (
    select k.*, c.slug, c.names, count(*) filter (where k.has_de) over (partition by k.canton) as total,
      (sum(length(k.line) + 1) over (partition by k.canton, k.big order by k.starts_at, k.line rows unbounded preceding) / 1400)::int + 1 as chunk
    from camps k join c on c.code = k.canton
  )
  insert into _k
  select 'daycamp.ch ' || canton || case when big then ' MS Sports' else '' end || ' (' || chunk || ')',
    -- chatbot_knowledge.source_url ist global eindeutig: Teil als Anker
    'https://daycamp.ch/' || case when max(total) >= 3 then 'kanton/' || slug else '' end || '#daycamps-' || lower(canton) ||
      case when big then '-ms' else '' end || '-' || chunk,
    -- MS Sports hat fast die Hälfte aller Camps; eigene Teile, damit kleinere Anbieter nicht untergehen (Philipp, 21.12.2026)
    case when big
      then 'Grosse Sportcamps von MS Sports im Kanton ' || names || ' (Teil ' || chunk || ', nach Datum). Sport: Fussball (Football), Polysport (ALDI Sportcamp), Bike, Tanz (Dance), Tennis/Badminton (Racket), Gaming. Nur vorschlagen, wenn Sport gewünscht ist oder sonst wenig passt, höchstens eines pro Antwort.'
      else 'Daycamps (ohne Übernachtung) von kleineren und lokalen Anbietern im Kanton ' || names || ' (Teil ' || chunk || ', nach Datum). Diese zuerst vorschlagen.' end ||
    case when max(total) >= 3 then ' Übersicht: https://daycamp.ch/kanton/' || slug else '' end || E'\n' ||
    string_agg(line, E'\n' order by starts_at, line)
  from numbered group by canton, big, slug, names, chunk;

  insert into _k values ('daycamp.ch Überblick', 'https://daycamp.ch/#ueberblick',
$o$daycamp.ch: neutrale Übersicht der Daycamps (betreute Ferienwochen ohne Übernachtung: morgens bringen, abends abholen) in der ganzen Schweiz, auf Deutsch, Französisch, Englisch und Italienisch. Sortiert nach Datum. Betrieben von der frilingue GmbH, Bern (info@frilingue.ch); eigene Angebote sind als «Angebot des Betreibers» markiert. Angemeldet wird immer direkt beim Anbieter; freie Plätze kennt nur der Anbieter.
Seiten: Startseite https://daycamp.ch/ · Campberater (fünf Fragen) https://daycamp.ch/campberater · Schulferien pro Kanton https://daycamp.ch/ferienkalender · Last Minute https://daycamp.ch/last-minute · Camp-Quiz https://daycamp.ch/camp-quiz · Merkliste https://daycamp.ch/merkliste · Elternratgeber https://daycamp.ch/blog · Über uns https://daycamp.ch/ueber-uns.
Französisch https://daycamp.ch/fr · Englisch https://daycamp.ch/en · Italienisch https://daycamp.ch/it. Camp eintragen (kostenlos, wird geprüft): https://familymap.ch/eintragen$o$);

  update public.chatbot_knowledge k set content = t.content, source_url = t.source_url, is_active = true, scrape_status = 'manual',
    last_scraped_at = now(), updated_at = now()
  from _k t where k.config_id = bot and k.source_name = t.source_name and (k.content is distinct from t.content or not k.is_active);
  insert into public.chatbot_knowledge (id, config_id, source_name, source_url, content, is_active, scrape_status, last_scraped_at)
  select gen_random_uuid(), bot, t.source_name, t.source_url, t.content, true, 'manual', now()
  from _k t where not exists (select 1 from public.chatbot_knowledge k where k.config_id = bot and k.source_name = t.source_name);
  update public.chatbot_knowledge k set is_active = false, updated_at = now()
  where k.config_id = bot and k.is_active and not exists (select 1 from _k t where t.source_name = k.source_name);
  select count(*) into n from _k;
  return n;
end $$;

revoke all on function kinderagenda.refresh_daycamp_bot_knowledge() from public, anon, authenticated;
select cron.schedule('kinderagenda-daycamp-bot-knowledge', '13 5 * * 1', 'select kinderagenda.refresh_daycamp_bot_knowledge()');
