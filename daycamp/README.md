# daycamp.ch

Neutrale Übersicht der Tagescamps (ohne Übernachtung) in der ganzen Schweiz, auf Deutsch und Französisch.
Zweite Website aus diesem Repository: liest dieselben Events wie familymap.ch (Schema `kinderagenda`)
und zeigt nur die Tagescamps. Gemeinsam genutzt wird `src/lib`; alles Eigene liegt in `daycamp/`.

    npm run demo:daycamp    # Vorschau mit erfundenen Beispielen (noindex), http://localhost:4321
    npm run build:daycamp   # echter Build, Ausgabe dist-daycamp/

## Was ein Tagescamp ist

- `events.camp_kind = 'day'` (Migration 0026), oder
- solange `camp_kind` leer ist: der Titel sagt es eindeutig (Day Camp, Tagescamp, camp de jour, Ferienbetreuung …),
  gleiche Regel wie der Filter «Day Camps» auf familymap.ch (`src/lib/special.ts`).

Zusätzliche Angaben aus 0026 (alle optional, NULL = unbekannt): `day_start`, `day_end`, `half_day`, `lunch_included`.
Fehlen die Spalten noch, baut die Seite ohne sie.

## Regeln

- Wie familymap.ch: nur `status = 'published'`, unbekannt bleibt leer, jeder Eintrag verlinkt die Anmeldung beim Anbieter.
- Neutral: Sortierung nur nach Datum. Eigene Angebote (`own_offer`) zeigen «Angebot des Betreibers»; «Über uns» sagt offen, wer dahintersteht.
- Kantonsseiten erst ab `MIN_EVENTS_PER_PAGE` (Standard 3) Einträgen; Seiten mit weniger sind noindex.
- Eine Seite gibt es pro Sprache nur mit Text in dieser Sprache.

## Aufschalten (Cloudflare Pages)

1. Neues Pages-Projekt aus diesem Repository: Build-Befehl `npm run build:daycamp`, Ausgabe `dist-daycamp`.
2. Umgebungsvariablen wie bei familymap.ch: `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`.
3. Domain daycamp.ch verbinden.
4. Search Console: URL-Präfix-Property mit HTML-Tag, Sitemap `https://daycamp.ch/sitemap.xml`.

## Vor dem Start

Stand 19.12.2026 (Abend): 34 Tagescamp-Termine von 6 Anbietern, davon 6 eigene (friLingue Daycamp Braunwald/Liddes).
So darf die Seite nicht online gehen: erst Angebote anderer Anbieter sammeln (Futurekids, Ferienpass/Ferienhort
der grossen Städte, Sportvereine, Museen), Ziel 150–200.

## Filter, Karte, Ratgeber (19.12.2026)

- Startseite und Kantonsseiten: Filter Kanton, Alter, Ferien (grobe Zeiträume aus dem Startdatum), Art (aus Kategorie
  und Titel), mit Mittagessen, halbtags. Gefiltert wird im Browser, die Filter stehen in der Adresse (teilbar).
- Liste nach Monat. Pro Monat höchstens 3 Camps je Anbieter, der Rest hinter «weitere Camps von …» – gleiche Regel
  für alle, damit kein grosser Anbieter die Liste füllt.
- Karte (Leaflet, swisstopo) mit denselben Filtern; nur Camps mit Koordinaten (kinderagenda-enrich).
- Ratgeber: `daycamp/src/lib/guides.ts`, Seiten `/ratgeber/…` und `/fr/conseils/…`, in der Sitemap.
