# Klassenlager-Regionen (für schoolweeks)

Stand 10.12.2026. Nur Regionen mit eigenen Häusern (Entscheid Philipp):

| key | Region | Häuser (venue slug) |
|---|---|---|
| `glarnerland` | Glarnerland (Braunwald) | coliving-adrenalin-braunwald |
| `grand-st-bernard` | Grosser St. Bernhard | coliving-petit-velan, rue-des-combins, coliving---relais-de-dranse, swissalps-coliving |
| `obersimmental` | Obersimmental (St. Stephan) | ferienlager-campogrande |
| `nendaz` | Nendaz / 4 Vallées (Siviez) | les-louerettes |

Camp Schwarzsee und Camp Estavayer sind bewusst nicht dabei (keine eigenen Unterkünfte, nie verkauft).

## Daten

- `kinderagenda.camp_regions`: Mittelpunkt, Radius (Standard 30 km Luftlinie), erlaubte Kantone (`cantons`, seit 10.12.2026: Glarnerland GL+SG, Obersimmental BE+FR, Nendaz und St. Bernhard VS – die Luftlinie allein holte Ziele hinter den Alpen), Häuser. Öffentlich lesbar.
- `kinderagenda.attractions.school_info` (jsonb): Schulangebot eines Ausflugsziels, geschrieben von
  `kinderagenda-schoolcheck`. Nur Angaben, deren Zitat wörtlich auf der offiziellen Seite steht.
  Ein Preis wird nur gespeichert, wenn jede Zahl im Zitat vorkommt. `result`: `checked`, `robots`,
  `blocked`, `refused`, `not_this_place`.
  Schulstufen (seit 10.12.2026): `levels` (`kindergarten`, `unterstufe`, `mittelstufe`, `oberstufe`, `sek2`) mit
  `levels_quote`. Die KI liefert nur das Zitat, die Stufen liest `_shared/schoolLevels.ts` daraus (Tests daneben:
  `node --experimental-strip-types --test supabase/functions/_shared/schoolLevels.test.ts`). Altersangaben zählen nicht.

## Funktionen

- `kinderagenda-schoolcheck` (POST, Header `x-cron-secret`): `{ region?, slug?, limit?, force?, dryRun? }`.
  Sucht auf der offiziellen Website Seiten für Schulen/Gruppen und zieht Angebot, Preis,
  Anmeldepflicht und Programm heraus. KI-Stufe light, zählt aufs Monatsbudget.
  Läuft täglich um 06:37 UTC (pg_cron `kinderagenda-schoolcheck`, Migration 0019): 5 Ziele, zuerst nie geprüfte,
  dann ältere als 90 Tage (`staleDays`). ~0.003 USD pro Ziel.
- `kinderagenda-camps` (GET, öffentlich): ohne Parameter die Regionen; mit `?region=<key>&lang=de|fr|it|en`
  alle veröffentlichten Ausflugsziele und Wanderungen im Umkreis, nach Distanz sortiert, mit
  Schulangebot, wo geprüft. Für die Klassenlager-Seiten von schoolweeks. In `school` heisst `true` belegt und
  `null` „steht nicht auf der Seite“ (seit 10.12.2026, vorher `false`); dazu `levels` und `levels_quote`.

Ausflugsziele ohne Koordinaten erscheinen nicht; `kinderagenda-enrich` holt sie.

## Regionsseiten „Familienferien in …“ (11.12.2026)

`src/lib/stays.ts` (STAY_REGIONS) spiegelt `kinderagenda.camp_regions`: dieselben vier Regionen, Mittelpunkte, 30 km und Kantone.
Pro Region gibt es eine Seite in vier Sprachen (`/familienferien/<key>`, `/fr/vacances-en-famille/…`, `/it/vacanze-in-famiglia/…`,
`/en/family-holidays/…`) mit Ausflügen und Wanderungen nach Distanz, FAQ und dem eigenen Haus der Region.
Unter 3 Einträgen ist eine Seite `noindex` und fehlt in der Sitemap.

- Familienhäuser (Family Hostel Braunwald, St. Bernhard) verlinken auf family-hostel.ch, Gruppenhäuser (Campogrande, Les Louerettes)
  auf die Schulreise-Seite von schoolweeks.frilingue.ch.
- `NearStay.astro` zeigt auf Ausflugs-, Event- und Wanderseiten das nächste eigene Haus der Region (Kanton + Distanz),
  sonst wie bisher den Kantonslink. Eigene Angebote und Wanderungen mit eigener `stay_url` bekommen keinen zweiten Kasten.
- Region ändern: zuerst `camp_regions`, dann `STAY_REGIONS` nachführen.
