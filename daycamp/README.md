# daycamp.ch

Neutrale Übersicht der Daycamps (ohne Übernachtung) in der ganzen Schweiz, auf Deutsch und Französisch.
Zweite Website aus diesem Repository: liest dieselben Events wie familymap.ch (Schema `kinderagenda`)
und zeigt nur die Daycamps. Gemeinsam genutzt wird `src/lib`; alles Eigene liegt in `daycamp/`.

    npm run demo:daycamp    # Vorschau mit erfundenen Beispielen (noindex), http://localhost:4321
    npm run build:daycamp   # echter Build, Ausgabe dist-daycamp/

## Was ein Daycamp ist

- `events.camp_kind = 'day'` (Migration 0026), oder
- solange `camp_kind` leer ist: der Titel sagt es eindeutig (Day Camp, Daycamp, camp de jour, Ferienbetreuung …),
  gleiche Regel wie der Filter «Day Camps» auf familymap.ch (`src/lib/special.ts`).

Zusätzliche Angaben aus 0026 (alle optional, NULL = unbekannt): `day_start`, `day_end`, `half_day`, `lunch_included`.
Fehlen die Spalten noch, baut die Seite ohne sie.

## Regeln

- Wie familymap.ch: nur `status = 'published'`, unbekannt bleibt leer, jeder Eintrag verlinkt die Anmeldung beim Anbieter.
- Neutral: Sortierung nur nach Datum. Eigene Angebote (`own_offer`) zeigen «Angebot des Betreibers»; «Über uns» sagt offen, wer dahintersteht.
- Kantonsseiten erst ab `MIN_EVENTS_PER_PAGE` (Standard 3) Einträgen; Seiten mit weniger sind noindex.
- Eine Seite gibt es pro Sprache nur mit Text in dieser Sprache.

## Event-Markup und SEO

- Einzeltermine verwenden den gemeinsamen Generator `src/lib/eventSchema.mjs` (DE/FR/EN/IT).
- Gruppen mit mehreren buchbaren Terminen erhalten eine ItemList; jedes Angebot erhält eine verlinkte, eigene `/session`-Detailseite mit Canonical und hreflang in der Sitemap.
- Event-Markup benötigt mindestens einen belegten Ort und ein Datum. Fehlen sowohl Strasse als auch Veranstaltungsort oder ist die Ortschaft unbekannt, bleibt die normale Seite online, jedoch ohne fehlerhaftes Event-Markup. Eine fehlende Strassenadresse wird nicht erfunden.
- Veranstalter-Websites stammen aus den bekannten Anbieterquellen; Anmeldelinks von Buchungsplattformen sind keine Veranstalter-Websites. Bilder verwenden die dargestellte Themenillustration.
- Ein publiziertes, geplantes Camp erhält EventScheduled. Verfügbarkeit und Performer werden nur bei ausdrücklich belegten Angaben gesetzt: Registrierungslinks sind kein Nachweis freier Plätze. Die derzeitige Datenquelle liefert keine Live-Platzbestände.
- Regressionstests: `node --test daycamp/src/lib/eventSchema.test.mjs`. Normaler Produktionsbuild prüft danach automatisch sämtliche erzeugten Camp-Seiten und die Session-Links in der Sitemap.
- Am 22.12.2026 wurde die fehlende Adresse von Kids Up Genève für 22 veröffentlichte Datensätze anhand der [offiziellen Stage-Seite](https://www.kidsup.ch/geneve/stages-vacances/) und [Anfahrtsseite](https://www.kidsup.ch/geneve/acces/) berichtigt.

## Aufschalten (Cloudflare Pages)

1. Neues Pages-Projekt aus diesem Repository: Build-Befehl `npm run build:daycamp`, Ausgabe `dist-daycamp`.
2. Umgebungsvariablen wie bei familymap.ch: `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`.
3. Domain daycamp.ch verbinden.
4. Search Console: URL-Präfix-Property mit HTML-Tag, Sitemap `https://daycamp.ch/sitemap.xml`.

## Neue Anbieter vom 31.12.2026

- 43 Anbieter aus der Websuche wurden mit `dryRun` geprüft; 38 liefern Termine und sind als `kinderagenda.sources` (`webpage`) aktiv. Ohne Termine und abgeschaltet: SC Aadorf, OFV (HTTP 403), TANZ-FABRIK, ADAC, Grimper.ch.
- Skischule Elm: fünf Sportferienwochen 2027 mit Bus sind einzeln geprüft und von Hand erfasst (`kind = 'manual'`, kein Import). Campstandort ist Elm; die Busregion steht nur im Titel und Text.
- Die Lanz Tennis Academy nennt auf der Campseite keinen Ort, ihre Termine warten in der Prüfliste.
- Lyceum Alpinum Zuoz (Junior Day Camp): vier Sommerwochen 2027, als `webpage`-Quelle aktiv.
- friLingue Winter Day Camp St. Bernhard: neun Wochen ab 3.1.2027 von Hand erfasst (`dedupe_key` `manual:frilingue-winter-day-camp:<Datum>`). Buchbare Wochen und Preis stehen im Anmeldeformular auf frilingue.ch/daycamp, der Ort wechselt pro Woche (Liddes, Bourg-Saint-Pierre, La Fouly) und stammt von der Skicamp-Seite. Philipp hat ihn bestätigt; Treffpunkt ist jeweils beim Haus. Der Block «Die Campwoche» (`DayProgramme`) gilt nur für Family Hostel und Futurekids und fehlt bei Einträgen mit Quelle frilingue.ch.
- Neue Termine erscheinen erst mit dem nächsten Build. Der tägliche Neubau (`rebuild.yml`) betrifft nur familymap.ch; daycamp.ch baut bei jedem Push auf `main`.

## Terminimport von MS Sports

Der allgemeine Familymap-Import bleibt aktiv. Zusätzlich liest Supabase die beiden englischen Terminlisten für [Polysport](https://www.mssports.ch/en/polysport-camps/dates) und [Fussball](https://www.mssports.ch/en/football-camps/dates) direkt aus. Die SQL-Migration `20261220195156_kinderagenda_daycamp_sync` ist im gemeinsamen Projekt bereits angewendet.

- Mittwochs um 06.15 UTC holt `kinderagenda-daycamp-fetch` beide Seiten über pg_net. Die Verarbeitung läuft um 06.17 und 06.35 UTC. Fertige Läufe werden übersprungen.
- Neue Standardtermine erhalten `status = 'review'`. Sie stehen in der Familymap-Prüfliste. Vor der Freigabe Datum, Veranstaltungsort, Anmeldeformular, Tagesbetreuung und mögliche Doppelungen prüfen. Bei Freigabe den nächsten Produktionsbuild von daycamp.ch abwarten oder in Cloudflare Pages auslösen.
- Die offiziellen Tagesprogramme für [Fussball](https://www.mssports.ch/fussballcamps/infos) und [Polysport](https://www.mssports.ch/polysportcamps/infos) nennen für 2027 09.30 bis 16.00 Uhr. Für spätere Jahre bleiben Zeiten offen. Preise und Altersgrenzen werden nicht abgeleitet.
- Nur selbst erstellte, weiterhin ungeprüfte Vorschläge mit passendem Titel und Camp-Typ erhalten aktualisierte Daten, Orte und Links. Publizierte, abgelehnte oder redaktionell anders klassifizierte Angebote werden nicht überschrieben. Fehlende Zeilen lösen keine Löschung aus. Das System prüft keine freien Plätze.
- Bei neuen Tabellenformaten, Anbieterwechseln oder Übernachtungsvarianten zuerst den Parser prüfen. Die Konfliktliste enthält Anbieter-Codes. Ein leerer Import oder HTTP-Fehler erscheint unter `error`. Läufe bleiben 90 Tage gespeichert.

### Kontrolle in Supabase

```sql
select r.requested_at, s.name, r.parsed, r.added, r.refreshed, r.conflicts, r.error
from daycamp_sync.runs r join kinderagenda.sources s on s.id = r.source_id
order by r.requested_at desc limit 12;

select title, starts_at, venue_name, source_url, review_reason
from kinderagenda.events
where status='review' and dedupe_key like 'daycamp:ms:%'
order by starts_at;
```

Bei Bedarf beide Jobs mit `cron.alter_job(job_id := jobid, active := false)` für die jeweilige Job-ID pausieren. Die zweite Aufgabe heisst `kinderagenda-daycamp-process`.

### Erster Abgleich am 20.12.2026

201 künftige Standardtermine, davon 168 neue Vorschläge. Die folgenden Konflikte beim Anbieter vor Änderungen nachprüfen.

| Code | Ort | Bestand | Terminliste |
| --- | --- | --- | --- |
| P27-002 | Thunstetten-Bützberg | Mehrzweckanalage Thunstetten | Mehrzweckanlage Thunstetten |
| P27-013 | Magden | Halle Juch | Halle Matte |
| F27-002 | Alpnach | Sportanlage Städderied | Sportanlage Städerried |
| F27-006 | Littau | Sportplatz Ruopigen | Sportanlage Ruopigen |
| F27-007 | Granges-Marnand | Place de sports Granges-Marnand | Place de Sport Granges-Marnand |
| F27-012 | Flawil | Sportanlage Schützenwiese | Rössli-Park-Arena |
| F27-015 | Trübbach | Fussballplatz Gufalons | Sportanlage Gufalons |
| F27-009 | Kreuzlingen | Übernachtung | Separate Tagesvariante |
| F27-013 | Näfels | Übernachtung | Separate Tagesvariante |


## Themenfilter und Design

- DE/FR/EN/IT: Schnellfilter für Fussball, Basketball, Ski & Snowboard, Programmieren und weitere Themen. Eine Veranstaltung kann mehreren Themen zugeordnet sein; beim Filtern und Zählen müssen sämtliche Kriterien für denselben Termin erfüllt sein.
- Die Kategorien mit mindestens drei lokalisierten Terminen erhalten indexierbare Themenseiten. Die vorbestehenden Pfade bleiben gleich; reine Katalog-Fallbackseiten sind noindex, follow.
- Verwende die bestehenden 16 WebP-Comicmotive passend zur Hauptaktivität (keine Fotos unbekannter tatsächlicher Veranstaltungen). Karten zeigen sie im ursprünglichen 4:3-Format; bei Wechsel des passenden Termins wird auch das Motiv aktualisiert.
- Nach dem Produktionsbuild prüft `daycamp/scripts/check-site.mjs` die Sitemap-URLs, Sprache, Titel, Meta-Beschreibung, Canonical, hreflang-Rückverweise, interne Links und die Filterdaten aller vier Sprachen; Event-Markup wird separat geprüft.
