// llms.txt – Kurzbeschreibung für KI-Suchen (ChatGPT, Perplexity, Claude …): was die Seite ist, wo was steht,
// wie verlässlich die Angaben sind. Wird bei jedem Build aus den Daten erzeugt, Zahlen sind also aktuell.
import type { APIRoute } from "astro";
import { loadData } from "../lib/data";
import { loadAttractions } from "../lib/attractions";
import { loadHikes } from "../lib/hikes";
import { mapPath } from "../lib/map";
import { THEMES, themePath, THT } from "../lib/themes";
import { OPERATOR } from "../lib/site";

export const GET: APIRoute = async ({ site }) => {
  const abs = (p: string) => new URL(p, site).href;
  const { events } = await loadData();
  const [attrs, hikes] = await Promise.all([loadAttractions(), loadHikes()]);
  const body = `# FamilyMap

> Ausflüge, Kinderwanderungen und Veranstaltungen für Kinder und Familien in der ganzen Schweiz, auf Deutsch, Französisch, Italienisch und Englisch. Betrieben von ${OPERATOR.name}.

Stand dieses Builds: ${events.length} kommende Kinder-Veranstaltungen, ${attrs.length} Ausflugsziele, ${hikes.length} Kinderwanderungen und Themenwege.

Wie die Angaben entstehen: Jede Zahl (Länge, Gehzeit, Alter, Preis) stammt von der offiziellen Seite des Anbieters und ist dort wörtlich belegt; die Quellen sind auf jeder Seite verlinkt. Was nicht belegt ist, fehlt lieber. Preise und Öffnungszeiten von Ausflugszielen werden nicht gespeichert, sondern verlinkt. Eigene Angebote des Betreibers (Family Hostel, friLingue-Tagescamps) sind als solche gekennzeichnet.

## Bereiche

- [Agenda: Veranstaltungen für Kinder](${abs("/")}): Kurse, Workshops, Theater, Ferienpass, nach Kanton und Ort
- [Ausflugsziele](${abs("/ausflugsziele")}): Museen, Zoos, Science Center, Burgen, Bäder – mit Alter, Regenwetter-Eignung und Anreise
- [Kinderwanderungen und Themenwege](${abs("/wanderungen")}): mit Länge, Gehzeit, Kinderwagen-Eignung und Höhepunkten für Kinder
- [Karte](${abs(mapPath("de"))}): alles auf einer Schweizer Karte
${THEMES.map((k) => `- [${THT[k].de.h1}](${abs(themePath("de", k))})`).join("\n")}

## Sprachen

- Deutsch: ${abs("/")}
- Français: ${abs("/fr")}
- Italiano: ${abs("/it")}
- English: ${abs("/en")}

## Optional

- [Sitemap mit allen Seiten](${abs("/sitemap.xml")})
- Kontakt: ${OPERATOR.email}
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
