# kinderagenda

Kinderkalender für die ganze Schweiz auf Deutsch, Französisch, Italienisch und Englisch.
Astro (statische Seiten) · Cloudflare Pages · Supabase-Projekt spark.connect.app, eigenes Schema `kinderagenda` (getrennt von AccoHub und allem anderen dort).

## Ausprobieren

    npm install
    npm run demo        # baut mit erfundenen Beispieldaten (noindex) und startet http://localhost:4321

## Mit echten Daten

1. Schema ist eingespielt (`supabase/migrations/0001_init.sql`). Damit die Website lesen kann, muss `kinderagenda` unter Supabase → Settings → API → Exposed schemas stehen.
2. `.env` aus `.env.example` füllen (`PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`).
3. `npm run build` → `dist/` auf Cloudflare Pages (Build-Befehl `npm run build`, Ausgabe `dist`).

Ohne Zugangsdaten baut die Seite leer; ein Supabase-Fehler bricht den Build ab, statt eine leere Seite zu veröffentlichen.

## Regeln (aus jugendsprachferien.ch gelernt)

- Sprache nur aus der URL: Deutsch ohne Präfix, sonst `/fr`, `/it`, `/en`.
- Genau ein Canonical pro Seite (`src/layouts/Base.astro`); hreflang nur zwischen Versionen, die es wirklich gibt.
- Eine Event-Seite gibt es in einer Sprache nur mit Text in dieser Sprache.
- Eine Ortsseite erst ab `MIN_EVENTS_PER_PAGE` (Standard 3) Einträgen in der jeweiligen Sprache.
- Unbekannte Werte bleiben leer (Preis `NULL` ≠ gratis). Keine Jahreszahlen in Titeln.
- Event-Schema (JSON-LD) nur mit belegten Feldern. Jedes Event verlinkt seine Quelle.
- Besucher lesen nur `status = 'published'` (RLS); geschrieben wird nur serverseitig.

## Struktur

    src/lib/        Typen, Sprache/Formatierung, Datenzugriff, Demo-Daten
    src/layouts/    Grundvorlage (Canonical, hreflang, Demo-Hinweis)
    src/components/ Startseite, Ortsseite, Event-Seite, Event-Liste
    src/pages/      DE-Routen; [lang]/ dieselben Routen für fr, it, en; sitemap.xml
    supabase/       Schema mit RLS und Grunddaten (Kantonshauptorte + grosse Orte, Kategorien)

## Nächste Schritte

1. Repository `felipelexander/kinderagenda` anlegen, Code hochladen.
2. Schema `kinderagenda` in der Supabase-API freigeben (Exposed schemas).
3. Erste Quellen erfassen (grosse, verlässliche zuerst, aus allen Sprachregionen); Edge Function zum Abholen (iCal zuerst) und AI-Auswertung.
4. Prüfliste (Admin-Seite) für Einträge mit `status = 'review'`.
