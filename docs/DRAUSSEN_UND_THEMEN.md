# Draussen spielen, Kindergeburtstag, Ferienlager, Teenager (11.12.2026)

Philipp: „Mach alle 1 bis 5“. Fünf neue Bereiche, alle aus vorhandenen oder frei lizenzierten Daten.

## 1 + 3 + 5: Orte aus OpenStreetMap

- Tabelle `kinderagenda.osm_places` (Migration 0024): Spielplätze, Abenteuerspielplätze, Feuerstellen,
  Freibäder/Badeplätze, Hallenbäder, Erlebnisbäder, Skateparks, Pumptracks.
- Funktion `kinderagenda-osm`:
  - `load` holt pro Kanton aus der Overpass-API, täglich 3 Kantone im Wechsel (pg_cron `kinderagenda-osm-load`, 03:17 UTC); jeder Kanton ist so alle 9 Tage frisch.
  - Server: overpass.osm.ch (Swiss OSM Association), Ersatz overpass.kumi.systems.
  - overpass-api.de sperrt die Adressen von Supabase dauerhaft. Das nicht umgehen.
  - `locate` trägt die Gemeinde von swisstopo nach, täglich (`kinderagenda-osm-locate`).
- Einordnung: `supabase/functions/_shared/osmClassify.ts` (Tests daneben). Was privat ist (`access=private/no/customers`), fällt weg.
- Was in OSM fehlt, wird nicht gelöscht, sondern auf `active = false` gesetzt.
- **Lizenz ODbL:** jede Seite mit diesen Daten zeigt `OSM_CREDIT` (src/lib/outdoor.ts) mit einem Link zu openstreetmap.org/copyright.
- Keine KI, keine Kosten.
- Seiten (je 4 Sprachen):
  - `/spielplaetze` und `/badis`, jeweils mit Kantonsseiten nach Gemeinde
  - Skateparks und Pumptracks auf `/teenager`

## 2: Kindergeburtstag

- Funktion `kinderagenda-birthdaycheck` (Muster `kinderagenda-schoolcheck`):
  - liest die offizielle Website jedes Ausflugsziels
  - speichert Angebot, Preis, Reservation und Inhalt nur, wenn ein wörtliches Zitat auf der Seite steht; jede Zahl des Preises muss im Zitat stehen
- Ergebnis in `attractions.birthday_info`, Zeitpunkt in `birthday_checked_at`.
- Täglich 15 Ziele (`kinderagenda-birthdaycheck`). Neu geprüft wird nach 180 Tagen.
- Kosten: etwa 1 Rappen pro Ziel.
- Seite: `/kindergeburtstag`.

## 4: Ferienlager & Camps

- Seite `/ferienlager` zeigt:
  - Termine mit Kategorie Sprachcamp oder Ferienpass oder mit einem eindeutigen Lager-Wort (`isCamp` in src/lib/special.ts)
  - die eigenen Angebote Jugendsprachferien und Family Hostel, **ausdrücklich als Angebot von frilingue gekennzeichnet**
- Mehr Lager kommen über neue Quellen in `kinderagenda.sources`.
- **Ein Bereich «Ferien & Camps» statt vieler Seiten:** Day Camps, Family Camps, Sprachcamps, Sportcamps und Lager mit Übernachtung sind Filter auf `/ferienlager` (`campTypes` in src/lib/special.ts, nur nach Titel, damit jede Sprache gleich einordnet). Darunter Links zu den Familienferien-Regionen.
  - Neue Ferienangebote kommen als Filter dazu, nicht als neue Seite (Philipp, 11.12.2026: lieber drei klare Bereiche – Heute/Wochenende, Ferien, Anlässe – als eine lange Liste).

## 5: Mit Teenagern

- Seite `/teenager` zeigt:
  - Termine ab 10 Jahren oder bis mindestens 14 Jahre
  - Ausflugsziele ab 8 Jahren oder mit klarem Teenager-Wort (Klettern, Escape Room, Seilpark …)
  - Skateparks und Pumptracks
- Altersfilter auf der Startseite neu bis 17.

## Regeln

- Seiten mit weniger als 3 Einträgen sind `noindex` und fehlen in der Sitemap.
- Keine Angabe ohne Quelle. Fehlt der Name in OSM, steht dort die Art („Spielplatz“), nie ein erfundener Name.
