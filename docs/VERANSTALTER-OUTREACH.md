# Veranstalter und Ausflugsziele anschreiben (Backlinks)

Ziel: Wer auf FamilyMap steht, erfährt davon und kann freiwillig ein kleines Badge mit Link einbauen.
Kein Kauf, keine Gegenleistung verlangen – nur informieren und das Badge anbieten.

Reihenfolge:
1. **Ausflugsziele** (167 Museen, Zoos, Bäder …): haben stabile Websites und oft eine Seite „Links / Partner / Familien“.
2. **Veranstalter mit vielen Terminen**: Ferienpässe (Pro Juventute Feriennet), Bibliotheken/Mediatheken, Museen, Kindertheater.
3. **Gemeinden, Familienvereine, Elternräte, Tourismusbüros** pro Kanton → Link auf die Kantonsseite.

Pro Empfänger den Link auf **seine eigene** FamilyMap-Seite einsetzen
(Ausflugsziel- oder Terminseite), nicht nur auf die Startseite.

## Versand: über Resend von familymap.ch (seit 1.1.2027)

Philipp, 1.1.2027: nicht mehr aus Gmail, sondern über Resend. Absender «Philipp von FamilyMap <noreply@familymap.ch>»,
Antworten gehen an `app_settings` `familymap_outreach_reply_to` (Philipps Postfach).

- Warteschlange `kinderagenda.outreach`: eine Zeile pro Ausflugsziel mit Adresse, Fundstelle (`email_source`, nur die
  eigene Website des Anbieters) und Sprache. Status `draft` → `approved` (Philipp gibt frei) → `sent` / `failed` / `skipped`.
- Funktion `kinderagenda-outreach`: `preview` (nichts senden), `test` (an die Antwortadresse), `send` (nur `approved`,
  höchstens 20 in 24 Stunden). Der Text steht in der Funktion in vier Sprachen, inklusive Hinweis auf /eintragen.
- Nach dem Senden trägt die Funktion den Kontakt in **Studio → People** ein (Marke FamilyMap, Status «contacted»,
  Verlauf «message»). Antwortet jemand, dort «interested», hat jemand das Badge eingebaut, «joined».
- Niemand wird zweimal angeschrieben: `attraction_slug` ist eindeutig.

Erste Welle (16.12.2026): 14 Ausflugsziele, Migration `20261216140000_familymap_outreach_people.sql` im Repo
accommodations-hub; 12 davon haben eine Adresse und stehen in der Warteschlange.

## Badge

Dateien: `https://familymap.ch/badge/familymap-de.svg` (auch `-fr`, `-it`, `-en`).

```html
<!-- Deutsch -->
<a href="https://familymap.ch/" title="Ausflüge mit Kindern in der Schweiz">
  <img src="https://familymap.ch/badge/familymap-de.svg" width="220" height="56" alt="Entdeckt auf FamilyMap – Ausflüge mit Kindern in der Schweiz">
</a>
<!-- Français -->
<a href="https://familymap.ch/fr" title="Sorties avec des enfants en Suisse">
  <img src="https://familymap.ch/badge/familymap-fr.svg" width="220" height="56" alt="À découvrir sur FamilyMap – sorties avec des enfants en Suisse">
</a>
<!-- Italiano -->
<a href="https://familymap.ch/it" title="Gite con bambini in Svizzera">
  <img src="https://familymap.ch/badge/familymap-it.svg" width="220" height="56" alt="Da scoprire su FamilyMap – gite con bambini in Svizzera">
</a>
```

Besser als die Startseite: `href` direkt auf die eigene Seite des Empfängers setzen.

## Mail-Vorlagen

Platzhalter: `{{name}}` (Organisation), `{{titel}}` (Angebot/Ausflugsziel), `{{link}}` (eigene FamilyMap-Seite).

### Deutsch

**Betreff:** {{titel}} ist auf FamilyMap

Guten Tag

Wir haben {{titel}} auf FamilyMap aufgenommen, einer kostenlosen Übersicht über Ausflüge, Kinderwanderungen und Kinderangebote in der ganzen Schweiz:
{{link}}

Für Sie ist das kostenlos und unverbindlich. Die Angaben stammen von Ihrer Website und verlinken direkt dorthin. Falls etwas nicht stimmt oder Sie nicht aufgeführt sein möchten, genügt eine kurze Antwort.

Wenn Sie Familien zeigen möchten, wo sie weitere Ideen finden, können Sie gerne dieses kleine Badge auf Ihrer Website einbinden:
https://familymap.ch/badge/familymap-de.svg (HTML-Code auf Anfrage oder direkt hier unten)

<a href="{{link}}"><img src="https://familymap.ch/badge/familymap-de.svg" width="220" height="56" alt="Entdeckt auf FamilyMap"></a>

Freundliche Grüsse
Philipp
FamilyMap · familymap.ch

### Français

**Objet :** {{titel}} est sur FamilyMap

Bonjour,

Nous avons ajouté {{titel}} sur FamilyMap, un aperçu gratuit des sorties, randonnées et activités pour enfants dans toute la Suisse :
{{link}}

C'est gratuit et sans engagement. Les informations viennent de votre site et renvoient directement vers lui. Si quelque chose est inexact ou si vous préférez ne pas y figurer, une courte réponse suffit.

Si vous souhaitez indiquer aux familles où trouver d'autres idées, vous pouvez intégrer ce petit badge sur votre site :

<a href="{{link}}"><img src="https://familymap.ch/badge/familymap-fr.svg" width="220" height="56" alt="À découvrir sur FamilyMap"></a>

Meilleures salutations
Philipp
FamilyMap · familymap.ch

### Italiano

**Oggetto:** {{titel}} è su FamilyMap

Buongiorno,

abbiamo inserito {{titel}} su FamilyMap, una panoramica gratuita di gite, escursioni e attività per bambini in tutta la Svizzera:
{{link}}

È gratuito e senza impegno. Le informazioni provengono dal vostro sito e rimandano direttamente ad esso. Se qualcosa non è corretto o preferite non comparire, basta una breve risposta.

Se volete indicare alle famiglie dove trovare altre idee, potete inserire questo piccolo badge sul vostro sito:

<a href="{{link}}"><img src="https://familymap.ch/badge/familymap-it.svg" width="220" height="56" alt="Da scoprire su FamilyMap"></a>

Cordiali saluti
Philipp
FamilyMap · familymap.ch

## Gemeinden / Vereine (Stufe 3) – Kurzvorlage

**Betreff:** Kostenlose Kinderagenda für {{kanton}}

Guten Tag

Auf familymap.ch sammeln wir Kinderangebote, Ausflugsziele und Kinderwanderungen – für den Kanton {{kanton}} hier:
{{link}}

Vielleicht ist das ein nützlicher Link für Ihre Familienseite. Neue Angebote aus Ihrer Gemeinde nehmen wir gerne kostenlos auf: https://familymap.ch/eintragen

Freundliche Grüsse
Philipp
