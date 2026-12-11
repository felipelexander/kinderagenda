// Draussen spielen (11.12.2026): Spielplätze, Abenteuerspielplätze, Feuerstellen, Badis, Skateparks und Pumptracks
// aus OpenStreetMap (Tabelle kinderagenda.osm_places, gefüllt von der Funktion kinderagenda-osm).
// Lizenz ODbL: jede Seite mit diesen Daten nennt «© OpenStreetMap-Mitwirkende» mit Link (OSM_CREDIT).
// Was OSM nicht sagt (Name, Eintritt, gedeckt), zeigen wir nicht – keine Vermutungen.
import { createClient } from "@supabase/supabase-js";
import type { Lang } from "./types";
import { prefix, cantonSlug, ALL_CANTONS } from "./i18n";
import { IS_DEMO } from "./data";

export type OsmKind = "playground" | "adventure_playground" | "firepit" | "swim_outdoor" | "swim_indoor" | "water_park" | "skatepark" | "pumptrack";
export type OsmPlace = { id: string; kind: OsmKind; name: string | null; lat: number; lon: number; canton: string; municipality: string | null; tags: Record<string, string> };

const GENERIC = /^(kinder)?(spielplatz|feuerstelle|grillplatz|grillstelle|feuerplatz|rastplatz|place de jeux|place de pique-nique|foyer|barbecue|parco giochi|focolare|griglia|playground|fire ?pit|bbq|skatepark|skate ?park|pump ?track|badi|badeplatz|schwimmbad|piscine|piscina)$/i;
const LAKE = /^(lac|lago) |see( \([A-Z]{2}\))?$/i;
let cache: Promise<OsmPlace[]> | null = null;
export function loadOsm(): Promise<OsmPlace[]> {
  cache ??= (async () => {
    const url = import.meta.env.PUBLIC_SUPABASE_URL, key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
    if (IS_DEMO || !url || !key) return [];
    const sb = createClient(url, key, { db: { schema: "kinderagenda" } });
    const out: OsmPlace[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from("osm_places").select("id,kind,name,lat,lon,canton,municipality,tags").eq("active", true).order("id").range(from, from + 999);
      if (error) throw new Error(`Supabase osm_places: ${error.message}`);
      // Ein Name, der nur die Art wiederholt («Feuerstelle», «Spielplatz»), ist kein Name
      // Seeflächen (swisstopo liefert dort «Zugersee (ZG)») sind keine Gemeinde
      for (const p of (data ?? []) as OsmPlace[]) out.push({ ...p,
        name: p.name && GENERIC.test(p.name.trim()) ? null : p.name,
        municipality: p.municipality && LAKE.test(p.municipality) ? null : p.municipality });
      if (!data || data.length < 1000) break;
    }
    return out;
  })();
  return cache;
}

export type OutKey = "play" | "swim";
export const OUT_KINDS: Record<OutKey, OsmKind[]> = {
  play: ["adventure_playground", "playground", "firepit"],
  swim: ["swim_outdoor", "water_park", "swim_indoor"],
};
export const TEEN_KINDS: OsmKind[] = ["skatepark", "pumptrack"];
export const OUT_SEG: Record<OutKey, Record<Lang, string>> = {
  play: { de: "spielplaetze", fr: "places-de-jeux", it: "parchi-giochi", en: "playgrounds" },
  swim: { de: "badis", fr: "baignade", it: "bagni", en: "swimming" },
};
export const outPath = (lang: Lang, k: OutKey, canton?: string) => `${prefix(lang)}/${OUT_SEG[k][lang]}${canton ? `/${cantonSlug(lang, canton)}` : ""}`;
export const OUT_CANTON_PATHS = (k: OutKey, lang: Lang) => ALL_CANTONS.map((c) => ({ canton: c, slug: cantonSlug(lang, c) }));

const LI: Record<Lang, number> = { de: 0, fr: 1, it: 2, en: 3 };
const KN: Record<OsmKind, [string, string, string, string, string, string, string, string]> = {
  // Einzahl de/fr/it/en, Mehrzahl de/fr/it/en
  playground: ["Spielplatz", "Place de jeux", "Parco giochi", "Playground", "Spielplätze", "Places de jeux", "Parchi giochi", "Playgrounds"],
  adventure_playground: ["Abenteuerspielplatz", "Place de jeux d'aventure", "Parco avventura per bambini", "Adventure playground", "Abenteuerspielplätze", "Places de jeux d'aventure", "Parchi avventura per bambini", "Adventure playgrounds"],
  firepit: ["Feuerstelle", "Place de pique-nique avec foyer", "Focolare", "Fire pit", "Feuerstellen", "Foyers et places de grillade", "Focolari", "Fire pits"],
  swim_outdoor: ["Badi / Badeplatz", "Piscine en plein air / plage", "Lido / spiaggia", "Outdoor pool / bathing spot", "Badis und Badeplätze", "Piscines en plein air et plages", "Lidi e spiagge", "Outdoor pools and bathing spots"],
  swim_indoor: ["Hallenbad", "Piscine couverte", "Piscina coperta", "Indoor pool", "Hallenbäder", "Piscines couvertes", "Piscine coperte", "Indoor pools"],
  water_park: ["Erlebnisbad", "Parc aquatique", "Parco acquatico", "Water park", "Erlebnisbäder", "Parcs aquatiques", "Parchi acquatici", "Water parks"],
  skatepark: ["Skatepark", "Skatepark", "Skatepark", "Skate park", "Skateparks", "Skateparks", "Skatepark", "Skate parks"],
  pumptrack: ["Pumptrack", "Pumptrack", "Pumptrack", "Pump track", "Pumptracks", "Pumptracks", "Pumptrack", "Pump tracks"],
};
export const osmKindName = (lang: Lang, k: OsmKind, plural = false) => KN[k][LI[lang] + (plural ? 4 : 0)];
export const osmTitle = (lang: Lang, p: OsmPlace) => p.name ?? osmKindName(lang, p.kind);
export const osmMapUrl = (p: OsmPlace) => `https://www.openstreetmap.org/?mlat=${p.lat.toFixed(6)}&mlon=${p.lon.toFixed(6)}#map=18/${p.lat.toFixed(6)}/${p.lon.toFixed(6)}`;
export const osmWebsite = (p: OsmPlace) => {
  const w = p.tags.website ?? p.tags["contact:website"];
  return w && /^https?:\/\//.test(w) ? w : null;
};

// Was OSM ausdrücklich sagt – kurz, in der Seitensprache
const FACT = {
  free: ["Eintritt frei", "Entrée libre", "Ingresso libero", "Free entry"],
  fee: ["kostenpflichtig", "payant", "a pagamento", "fee"],
  covered: ["gedeckt", "couvert", "coperto", "covered"],
  wheel: ["rollstuhlgängig", "accessible en fauteuil", "accessibile in sedia a rotelle", "wheelchair accessible"],
  water: ["Trinkwasser", "eau potable", "acqua potabile", "drinking water"],
  wc: ["WC", "WC", "WC", "toilets"],
} as const;
export function osmFacts(lang: Lang, p: OsmPlace): string[] {
  const i = LI[lang], t = p.tags, f: string[] = [];
  if (t.fee === "no") f.push(FACT.free[i]); else if (t.fee === "yes") f.push(FACT.fee[i]);
  if (t.covered === "yes") f.push(FACT.covered[i]);
  if (t.wheelchair === "yes") f.push(FACT.wheel[i]);
  if (t.drinking_water === "yes") f.push(FACT.water[i]);
  if (t.toilets === "yes") f.push(FACT.wc[i]);
  return f;
}

export const OSM_CREDIT: Record<Lang, string> = {
  de: "Daten: © OpenStreetMap-Mitwirkende (ODbL). Fehlt etwas oder stimmt etwas nicht? Auf openstreetmap.org kann es jede und jeder korrigieren – wir übernehmen Änderungen monatlich.",
  fr: "Données : © contributeurs OpenStreetMap (ODbL). Il manque quelque chose ou une info est fausse ? Chacun peut la corriger sur openstreetmap.org – nous reprenons les modifications chaque mois.",
  it: "Dati: © contributori di OpenStreetMap (ODbL). Manca qualcosa o un dato è sbagliato? Chiunque può correggerlo su openstreetmap.org – riprendiamo le modifiche ogni mese.",
  en: "Data: © OpenStreetMap contributors (ODbL). Something missing or wrong? Anyone can fix it on openstreetmap.org – we pick up changes every month.",
};

type OT = { nav: string; title: (c?: string) => string; h1: (c?: string) => string; desc: (c?: string) => string; intro: string; byCanton: string; byTown: string; more: (n: number, what: string) => string; map: string; site: string; total: (n: number) => string; none: string; unknownTown: string };
export const OUT_T: Record<OutKey, Record<Lang, OT>> = {
  play: {
    de: { nav: "Spielplätze", title: (c) => c ? `Spielplätze & Feuerstellen im Kanton ${c}` : "Spielplätze, Abenteuerspielplätze & Feuerstellen in der Schweiz",
      h1: (c) => c ? `Spielplätze und Feuerstellen im Kanton ${c}` : "Spielplätze, Abenteuerspielplätze und Feuerstellen",
      desc: (c) => c ? `Alle öffentlichen Spielplätze, Abenteuerspielplätze und Feuerstellen im Kanton ${c} – nach Gemeinde, mit Karte.` : "Öffentliche Spielplätze, Abenteuerspielplätze und Feuerstellen in allen 26 Kantonen – nach Gemeinde, mit Karte.",
      intro: "Für spontane Nachmittage: öffentliche Spielplätze, Abenteuerspielplätze und Feuerstellen zum Bräteln, nach Gemeinde geordnet. Ein Klick auf «Karte» zeigt den genauen Ort.",
      byCanton: "Nach Kanton", byTown: "Nach Gemeinde", more: (n, w) => `+ ${n} weitere ${w}`, map: "Karte", site: "Website", total: (n) => `${n} Orte`, none: "Noch keine Einträge.", unknownTown: "Weitere Orte" },
    fr: { nav: "Places de jeux", title: (c) => c ? `Places de jeux et foyers – canton ${c}` : "Places de jeux, places d'aventure et foyers en Suisse",
      h1: (c) => c ? `Places de jeux et foyers – canton ${c}` : "Places de jeux, places d'aventure et foyers",
      desc: (c) => c ? `Toutes les places de jeux publiques, places d'aventure et foyers du canton ${c} – par commune, avec carte.` : "Places de jeux publiques, places d'aventure et foyers dans les 26 cantons – par commune, avec carte.",
      intro: "Pour les après-midis improvisés : places de jeux publiques, places de jeux d'aventure et foyers pour griller, classés par commune. « Carte » montre l'endroit exact.",
      byCanton: "Par canton", byTown: "Par commune", more: (n, w) => `+ ${n} autres : ${w.toLowerCase()}`, map: "Carte", site: "Site web", total: (n) => `${n} lieux`, none: "Pas encore d'entrées.", unknownTown: "Autres lieux" },
    it: { nav: "Parchi giochi", title: (c) => c ? `Parchi giochi e focolari – Canton ${c}` : "Parchi giochi, parchi avventura e focolari in Svizzera",
      h1: (c) => c ? `Parchi giochi e focolari – Canton ${c}` : "Parchi giochi, parchi avventura e focolari",
      desc: (c) => c ? `Tutti i parchi giochi pubblici, parchi avventura e focolari del Canton ${c} – per comune, con mappa.` : "Parchi giochi pubblici, parchi avventura e focolari in tutti i 26 cantoni – per comune, con mappa.",
      intro: "Per i pomeriggi improvvisati: parchi giochi pubblici, parchi avventura e focolari per grigliare, ordinati per comune. «Mappa» mostra il luogo esatto.",
      byCanton: "Per cantone", byTown: "Per comune", more: (n, w) => `+ altri ${n}: ${w.toLowerCase()}`, map: "Mappa", site: "Sito web", total: (n) => `${n} luoghi`, none: "Ancora nessuna voce.", unknownTown: "Altri luoghi" },
    en: { nav: "Playgrounds", title: (c) => c ? `Playgrounds & fire pits in canton ${c}` : "Playgrounds, adventure playgrounds & fire pits in Switzerland",
      h1: (c) => c ? `Playgrounds and fire pits in canton ${c}` : "Playgrounds, adventure playgrounds and fire pits",
      desc: (c) => c ? `All public playgrounds, adventure playgrounds and fire pits in canton ${c} – by municipality, with map.` : "Public playgrounds, adventure playgrounds and fire pits in all 26 cantons – by municipality, with map.",
      intro: "For spontaneous afternoons: public playgrounds, adventure playgrounds and fire pits for a sausage on a stick, sorted by municipality. “Map” shows the exact spot.",
      byCanton: "By canton", byTown: "By municipality", more: (n, w) => `+ ${n} more ${w.toLowerCase()}`, map: "Map", site: "Website", total: (n) => `${n} places`, none: "No entries yet.", unknownTown: "Other places" },
  },
  swim: {
    de: { nav: "Badis", title: (c) => c ? `Badis, Seebäder & Hallenbäder im Kanton ${c}` : "Badis, Seebäder & Hallenbäder in der Schweiz",
      h1: (c) => c ? `Badis, Seebäder und Hallenbäder im Kanton ${c}` : "Badis, Seebäder und Hallenbäder",
      desc: (c) => c ? `Freibäder, Seebäder, Badeplätze, Erlebnis- und Hallenbäder im Kanton ${c} – nach Gemeinde, mit Karte.` : "Freibäder, Seebäder, Badeplätze, Erlebnis- und Hallenbäder in der ganzen Schweiz – nach Kanton und Gemeinde.",
      intro: "Freibäder, Seebäder und Flussbadeplätze für den Sommer, Erlebnis- und Hallenbäder fürs ganze Jahr. Öffnungszeiten und Wasserqualität bitte vor dem Besuch beim Bad oder bei der Gemeinde prüfen.",
      byCanton: "Nach Kanton", byTown: "Nach Gemeinde", more: (n, w) => `+ ${n} weitere ${w}`, map: "Karte", site: "Website", total: (n) => `${n} Orte zum Baden`, none: "Noch keine Einträge.", unknownTown: "Weitere Orte" },
    fr: { nav: "Baignade", title: (c) => c ? `Piscines et plages – canton ${c}` : "Piscines, plages et bains en Suisse",
      h1: (c) => c ? `Piscines, plages et bains – canton ${c}` : "Piscines, plages et bains pour les familles",
      desc: (c) => c ? `Piscines en plein air, plages, parcs aquatiques et piscines couvertes du canton ${c} – par commune, avec carte.` : "Piscines en plein air, plages, parcs aquatiques et piscines couvertes dans toute la Suisse – par canton et commune.",
      intro: "Piscines en plein air, plages de lac et de rivière pour l'été, parcs aquatiques et piscines couvertes toute l'année. Vérifie les horaires et la qualité de l'eau auprès de la piscine ou de la commune.",
      byCanton: "Par canton", byTown: "Par commune", more: (n, w) => `+ ${n} autres : ${w.toLowerCase()}`, map: "Carte", site: "Site web", total: (n) => `${n} lieux pour se baigner`, none: "Pas encore d'entrées.", unknownTown: "Autres lieux" },
    it: { nav: "Bagni", title: (c) => c ? `Lidi e piscine – Canton ${c}` : "Lidi, spiagge e piscine in Svizzera",
      h1: (c) => c ? `Lidi, spiagge e piscine – Canton ${c}` : "Lidi, spiagge e piscine per famiglie",
      desc: (c) => c ? `Piscine all'aperto, lidi, parchi acquatici e piscine coperte del Canton ${c} – per comune, con mappa.` : "Piscine all'aperto, lidi, parchi acquatici e piscine coperte in tutta la Svizzera – per cantone e comune.",
      intro: "Piscine all'aperto, lidi sul lago e sul fiume per l'estate, parchi acquatici e piscine coperte tutto l'anno. Controlla orari e qualità dell'acqua presso la piscina o il comune.",
      byCanton: "Per cantone", byTown: "Per comune", more: (n, w) => `+ altri ${n}: ${w.toLowerCase()}`, map: "Mappa", site: "Sito web", total: (n) => `${n} luoghi per nuotare`, none: "Ancora nessuna voce.", unknownTown: "Altri luoghi" },
    en: { nav: "Swimming", title: (c) => c ? `Pools & lidos in canton ${c}` : "Outdoor pools, lidos & indoor pools in Switzerland",
      h1: (c) => c ? `Outdoor pools, lidos and indoor pools in canton ${c}` : "Outdoor pools, lidos and indoor pools",
      desc: (c) => c ? `Outdoor pools, lake and river lidos, water parks and indoor pools in canton ${c} – by municipality, with map.` : "Outdoor pools, lake lidos, water parks and indoor pools across Switzerland – by canton and municipality.",
      intro: "Outdoor pools and lake or river lidos for summer, water parks and indoor pools all year. Please check opening hours and water quality with the pool or the municipality before you go.",
      byCanton: "By canton", byTown: "By municipality", more: (n, w) => `+ ${n} more ${w.toLowerCase()}`, map: "Map", site: "Website", total: (n) => `${n} places to swim`, none: "No entries yet.", unknownTown: "Other places" },
  },
};
