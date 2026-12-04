# Links von eigenen Websites auf FamilyMap

Für eine neue Domain sind Links von bestehenden, schon indexierten Seiten das stärkste Signal.
Wenige, passende Links im Inhalt (nicht nur im Footer) wirken mehr als viele.

Regeln:
- Ein normaler Link, kein `rel="nofollow"` – es sind unsere eigenen Seiten, das ist legitim.
- Linktext beschreibt das Ziel („Ausflüge mit Kindern im Wallis“), nicht „hier klicken“.
- Auf die passende Region verlinken, nicht nur auf die Startseite.
- Sprache der Seite = Sprache des Ziels (`/fr/...` auf französischen Seiten).

## Family Hostel (Bourg-Saint-Pierre, Wallis)

**Erledigt 4.12.2026:** Unter jedem Blogartikel steht ein Hinweis-Kasten (`src/components/FamilyMapLink.tsx` im Repo family-hostel, PR #7): Winter → /winter, Wanderungen → /wanderungen, sonst → Wallis, in der Sprache der Seite. Die Schnipsel unten sind für weitere Stellen.

Im Abschnitt „Region“ oder „Aktivitäten“, bzw. im Blogartikel `region-sankt-bernhard-entdecken`:

```html
<!-- de -->
<p>Mehr Ideen für Ausflüge mit Kindern in der Region findest du auf
  <a href="https://familymap.ch/kanton/wallis">FamilyMap: Ausflüge und Kinderwanderungen im Wallis</a>.</p>
<!-- fr -->
<p>D'autres idées de sorties avec des enfants dans la région sur
  <a href="https://familymap.ch/fr/canton/valais">FamilyMap : excursions et randonnées en famille en Valais</a>.</p>
<!-- en -->
<p>More family days out in the area on
  <a href="https://familymap.ch/en/map">FamilyMap: a map of kids' activities in Switzerland</a>.</p>
```

In den Artikeln `beste-wanderwege-familien` und `winteraktivitaeten-familie` je ein Satz:

```html
<p>Geprüfte Kinderwanderungen mit Länge, Gehzeit und Kinderwagen-Angabe:
  <a href="https://familymap.ch/wanderungen">Kinderwanderungen in der Schweiz</a>.</p>
<p>Schlitteln, Eislaufen und warme Ausflugsziele:
  <a href="https://familymap.ch/winter">Winterausflüge mit Kindern</a>.</p>
```

## friLingue (Freiburg)

Auf der Seite der Tagescamps / Ferienangebote:

```html
<!-- de -->
<p>Weitere Ferienideen für Kinder in der Region:
  <a href="https://familymap.ch/kanton/freiburg">Kinder-Agenda und Ausflüge im Kanton Freiburg</a>.</p>
<!-- fr -->
<p>D'autres idées de vacances pour les enfants dans la région :
  <a href="https://familymap.ch/fr/canton/fribourg">agenda et sorties pour enfants dans le canton de Fribourg</a>.</p>
```

## Footer (alle eigenen Seiten, zusätzlich)

```html
<a href="https://familymap.ch">FamilyMap – Ausflüge mit Kindern in der Schweiz</a>
```
