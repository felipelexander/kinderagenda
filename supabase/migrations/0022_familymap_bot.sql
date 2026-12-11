-- FamilyMap-Chatbot (Philipp, 11.12.2026: „AI-Bot auf die Website, möglichst wenig Ressourcen“).
--
-- Kein eigener Bot: Hub guest-chatbot mit eigener chatbot_configs-Zeile (Regel AccoHub CLAUDE.md),
-- Gespräche landen in chat_conversations → Inbox. Modell: Standard des Hub-Bots (Haiku, das günstigste).
-- Wissen: kompakte Listen pro Kanton (Ausflugsziele, Wanderungen) mit Links, aus kinderagenda erzeugt,
-- jeden Montag neu (kinderagenda.refresh_bot_knowledge). Kurze Zeilen (≤ 2500 Zeichen), damit pro Frage
-- nur wenige Tausend Tokens in den Prompt gehen. Events nicht im Wissen (ändern täglich) – der Bot verweist
-- auf die Kantons- und Themenseiten. Veraltete Zeilen werden ausgeschaltet, nie gelöscht.

insert into public.chatbot_configs (id, website_url, welcome_message, primary_color, position, is_active, custom_instructions,
  show_contact_options, contact_email, response_tone, response_language, forbidden_topics, require_visitor_name, collect_visitor_email)
values ('c0a1b001-0000-4000-8000-000000000006', 'https://familymap.ch',
  'Hallo! Ich helfe dir, Ausflüge und Wanderungen mit Kindern in der Schweiz zu finden. Wo seid ihr und wie alt sind die Kinder?',
  '#0b7a68', 'bottom-right', true,
$i$Du bist der Assistent von FamilyMap (familymap.ch), einem kostenlosen Verzeichnis für Ausflüge, Wanderungen und Termine mit Kindern und Teenagern in der Schweiz.
- Empfiehl nur Ausflugsziele und Wanderungen aus deinem Wissen und gib immer den Link dazu. Erfinde nichts: keine Öffnungszeiten, Preise oder Termine, die nicht im Wissen stehen; dafür auf die verlinkte Seite verweisen.
- Frag kurz nach Region und Alter der Kinder, wenn das fehlt. Antworte knapp: höchstens 3–5 Vorschläge, je eine Zeile mit Link.
- Termine und Events (Märkte, Theater, Kurse, Ferienpass) ändern täglich: verweise auf die Kantonsseite (https://familymap.ch/kanton/<kanton>) oder Themenseiten (Winter, Weihnachten, gratis, Kinderwagen, Kleinkinder, Karte).
- Ferien mit Kindern: In Braunwald (GL) und am Grossen St. Bernhard (VS) gibt es das Family Hostel (https://family-hostel.ch); erwähne es nur, wenn jemand nach Übernachten oder Ferien in diesen Regionen fragt.
- Veranstalter, die etwas eintragen möchten: https://familymap.ch/eintragen (kostenlos, wird geprüft).
- Bei ernsten Sorgen um ein Kind oder in einer Krise: Elternnotruf 0848 35 45 55 (24 h), für Kinder und Jugendliche Pro Juventute 147, im Notfall 144/117. Keine medizinische oder psychologische Beratung.
- Frag nie nach Namen, Adressen oder Fotos von Kindern.$i$,
  false, null, 'friendly', 'auto',
  'Medizinische Diagnosen, Rechtsberatung, Politik, Werbung für andere Anbieter', false, false)
on conflict (id) do nothing;

create or replace function kinderagenda.refresh_bot_knowledge()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  bot constant uuid := 'c0a1b001-0000-4000-8000-000000000006';
  n integer := 0;
begin
  create temp table _k (source_name text primary key, source_url text, content text) on commit drop;

  with c(code, slug, names) as (values ('AG','aargau','Aargau Argovie Argovia'),('AI','appenzell-innerrhoden','Appenzell Innerrhoden'),('AR','appenzell-ausserrhoden','Appenzell Ausserrhoden'),('BE','bern','Bern Berne Berna'),('BL','basel-landschaft','Basel-Landschaft Bâle-Campagne Basilea'),('BS','basel-stadt','Basel Bâle Basilea'),('FR','freiburg','Freiburg Fribourg Friburgo'),('GE','genf','Genf Genève Geneva Ginevra'),('GL','glarus','Glarus Glaris Glarona Glarnerland'),('GR','graubuenden','Graubünden Grisons Grigioni'),('JU','jura','Jura Giura'),('LU','luzern','Luzern Lucerne Lucerna'),('NE','neuenburg','Neuenburg Neuchâtel'),('NW','nidwalden','Nidwalden Nidwald'),('OW','obwalden','Obwalden Obwald'),('SG','st-gallen','St. Gallen Saint-Gall San Gallo'),('SH','schaffhausen','Schaffhausen Schaffhouse Sciaffusa'),('SO','solothurn','Solothurn Soleure Soletta'),('SZ','schwyz','Schwyz Svitto'),('TG','thurgau','Thurgau Thurgovie Turgovia'),('TI','tessin','Tessin Ticino'),('UR','uri','Uri'),('VD','waadt','Waadt Vaud'),('VS','wallis','Wallis Valais Vallese'),('ZG','zug','Zug Zoug Zugo'),('ZH','zuerich','Zürich Zurich Zurigo')),
  items as (
    select 'Ausflugsziele' as what, a.canton, a.name as sortkey,
      '• ' || a.name || ' (' || a.locality || ') – ' ||
      case a.kind when 'museum' then 'Museum' when 'science' then 'Wissenschaft/Technik' when 'zoo' then 'Zoo/Tierpark' when 'castle' then 'Burg/Schloss'
        when 'experience' then 'Erlebnis' when 'farm' then 'Bauernhof' when 'bath' then 'Bad' when 'indoor' then 'Indoor (Spielplatz, Trampolin, Klettern)' else 'Natur' end ||
      coalesce(', Alter ' || a.age_min || coalesce('–' || a.age_max, '+'), '') ||
      case when a.rain_ok then ', auch bei Regen' else '' end || case when a.stroller_ok then ', Kinderwagen ok' else '' end ||
      coalesce('. ' || left(split_part(a.summary_de, '. ', 1), 140), '') ||
      ' – https://familymap.ch/ausflugsziele/' || a.slug as line
    from kinderagenda.attractions a where a.status = 'published'
    union all
    select 'Wanderungen', h.canton, h.name,
      '• ' || h.name || ' (' || h.locality || ') – Wanderung' ||
      coalesce(', ' || trim(to_char(h.distance_km, 'FM990.0')) || ' km', '') ||
      coalesce(', ' || round(h.duration_min / 60.0, 1) || ' Std.', '') ||
      coalesce(', ab ' || h.min_age || ' J.', '') || case when h.stroller_ok then ', Kinderwagen ok' else '' end ||
      case when h.season ilike '%winter%' then ', Winterwanderung' else '' end ||
      ' – https://familymap.ch/wanderungen/' ||
      trim(both '-' from regexp_replace(translate(replace(replace(replace(lower(h.locality),'ä','ae'),'ö','oe'),'ü','ue'),'àâáèéêëìîíïòôóùûúçñ','aaaeeeeiiiiooouuucn'),'[^a-z0-9]+','-','g')) ||
      '/' || h.slug
    from kinderagenda.hikes h where h.status = 'published'
  ),
  numbered as (
    select i.*, c.slug, c.names,
      (sum(length(i.line) + 1) over (partition by i.what, i.canton order by i.sortkey rows unbounded preceding) / 2300)::int + 1 as chunk
    from items i join c on c.code = i.canton
  )
  insert into _k
  select 'FamilyMap ' || what || ' ' || canton || ' (' || chunk || ')',
    'https://familymap.ch/kanton/' || slug || '#' || lower(what) || '-' || chunk,
    what || ' mit Kindern im Kanton ' || names || ' (Teil ' || chunk || '). Termine und Events: https://familymap.ch/kanton/' || slug || E'\n' || string_agg(line, E'\n' order by sortkey)
  from numbered group by what, canton, slug, names, chunk;

  insert into _k values ('FamilyMap Überblick', 'https://familymap.ch/',
$o$FamilyMap (familymap.ch): kostenloses Verzeichnis für Ausflüge, Wanderungen, Familienferien und Termine mit Kindern und Teenagern in der ganzen Schweiz, auf Deutsch, Französisch, Italienisch und Englisch. Jeder Eintrag ist an der offiziellen Quelle geprüft.
Seiten: Startseite mit Terminen https://familymap.ch/ · Ausflugsziele https://familymap.ch/ausflugsziele · Wanderungen https://familymap.ch/wanderungen · Karte https://familymap.ch/karte · Gratis-Ausflüge https://familymap.ch/gratis · mit Kinderwagen https://familymap.ch/kinderwagen · mit Kleinkindern https://familymap.ch/kleinkinder · Winter (Schlitteln, Eisbahn, Indoor) https://familymap.ch/winter · Weihnachten (Weihnachtsmärkte, Kerzenziehen) https://familymap.ch/weihnachten.
Termine, Events, Kurse, Ferienpass, Märkte, Theater pro Kanton: https://familymap.ch/kanton/<kanton>, z. B. /kanton/bern, /kanton/zuerich, /kanton/tessin, /kanton/wallis, /kanton/graubuenden, /kanton/st-gallen, /kanton/waadt, /kanton/genf.
Familienferien mit Unterkunft: Braunwald https://familymap.ch/familienferien/braunwald · Grosser St. Bernhard https://familymap.ch/familienferien/grosser-st-bernhard · Obersimmental https://familymap.ch/familienferien/obersimmental · Nendaz https://familymap.ch/familienferien/nendaz. Family Hostel: https://family-hostel.ch.
Angebot eintragen (Veranstalter, kostenlos, wird geprüft): https://familymap.ch/eintragen. Eltern-Check: Eltern bewerten Ausflugsziele und Wanderungen nach dem Besuch (Alter, Dauer, Regen, Kinderwagen).
Französisch: https://familymap.ch/fr · Italienisch: https://familymap.ch/it · Englisch: https://familymap.ch/en$o$);

  -- vorhandene Zeilen aktualisieren, neue anlegen, verschwundene ausschalten (nie löschen)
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
revoke all on function kinderagenda.refresh_bot_knowledge() from public, anon, authenticated;
grant execute on function kinderagenda.refresh_bot_knowledge() to service_role;

select kinderagenda.refresh_bot_knowledge();
select cron.schedule('kinderagenda-bot-knowledge', '11 5 * * 1', 'select kinderagenda.refresh_bot_knowledge()');
