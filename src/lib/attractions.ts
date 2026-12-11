// Ausflugsziele für Kinder: ganzjährige Orte. Preise/Öffnungszeiten verlinken wir, statt sie zu speichern.
import { createClient } from "@supabase/supabase-js";
import type { Lang, Attraction, AttractionKind } from "./types";
import { prefix } from "./i18n";
import { IS_DEMO } from "./data";

let cache: Promise<Attraction[]> | null = null;
export function loadAttractions(): Promise<Attraction[]> {
  cache ??= (async () => {
    const url = import.meta.env.PUBLIC_SUPABASE_URL, key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
    if (IS_DEMO || !url || !key) return [];
    const sb = createClient(url, key, { db: { schema: "kinderagenda" } });
    const { data, error } = await sb.from("attractions")
      .select("id,slug,name,kind,canton,locality,address,website,age_min,age_max,rain_ok,stroller_ok,duration_hint,highlights,highlights_fr,highlights_it,highlights_en,source_urls,summary_de,summary_fr,summary_it,summary_en,lat,lon,image_url,image_page,image_author,image_license,image_license_url,birthday_info")
      .eq("status", "published").order("name");
    if (error) throw new Error(`Supabase attractions: ${error.message}`);
    return (data ?? []) as Attraction[];
  })();
  return cache;
}

export const ATTR_SEG: Record<Lang, string> = { de: "ausflugsziele", fr: "excursions", it: "gite", en: "attractions" };
export const attractionsPath = (lang: Lang) => `${prefix(lang)}/${ATTR_SEG[lang]}`;
export const attractionPath = (lang: Lang, a: Attraction) => `${attractionsPath(lang)}/${a.slug}`;
export const attractionSummary = (a: Attraction, lang: Lang) => a[`summary_${lang}`];
export const attractionHasLang = (a: Attraction, lang: Lang) => !!attractionSummary(a, lang);
export const attractionHighlights = (a: Attraction, lang: Lang) => (lang === "de" ? a.highlights : a[`highlights_${lang}`]) ?? [];

// Commons-Vorschaubild in Standardgrösse (Wikimedia liefert nur feste Breiten zuverlässig aus)
export const commonsThumb = (url: string, w: 330 | 500 | 960) => {
  const u = url.split("?")[0];
  return u.includes("/thumb/") ? u.replace(/\/\d+px-([^/]+)$/, `/${w}px-$1`) : u; // kleines Original: so lassen
};
export const PHOTO = { de: "Foto", fr: "Photo", it: "Foto", en: "Photo" } as const;
// Luftlinie in km
export const distKm = (a: { lat: number | null; lon: number | null }, b: { lat: number | null; lon: number | null }) => {
  if (a.lat == null || a.lon == null || b.lat == null || b.lon == null) return Infinity;
  const r = Math.PI / 180, x = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
};

// Motiv der Karten aus vorhandenen Illustrationen
export const KIND_MOTIF: Record<AttractionKind, string> = {
  museum: "museum", science: "technik", zoo: "natur", castle: "museum", experience: "ausflug",
  farm: "natur", bath: "sport", indoor: "sport", nature: "natur",
};

export const KIND_NAME: Record<AttractionKind, [string, string, string, string]> = {
  museum: ["Museum", "Musée", "Museo", "Museum"],
  science: ["Wissen & Technik", "Science & technique", "Scienza e tecnica", "Science & technology"],
  zoo: ["Zoo & Tierpark", "Zoo & parc animalier", "Zoo e parco animali", "Zoo & wildlife park"],
  castle: ["Burg & Schloss", "Château", "Castello", "Castle"],
  experience: ["Erlebnis", "Expérience", "Esperienza", "Experience"],
  farm: ["Bauernhof", "Ferme", "Fattoria", "Farm"],
  bath: ["Baden", "Baignade", "Bagni", "Swimming"],
  indoor: ["Indoor-Spielen", "Jeux en salle", "Giochi al coperto", "Indoor play"],
  nature: ["Natur", "Nature", "Natura", "Nature"],
};
const LI: Record<Lang, number> = { de: 0, fr: 1, it: 2, en: 3 };
export const kindName = (lang: Lang, k: AttractionKind) => KIND_NAME[k][LI[lang]];

export const AT = {
  de: {
    inPlace: (n: string) => `Ausflugsziele mit Kindern: ${n}`,
    nav: "Ausflugsziele", title: "Ausflugsziele für Kinder in der Schweiz",
    lead: "Museen, Zoos, Science Center und Erlebnisse, die Kindern gefallen. Mit Alter, Regenwetter-Tipp und Anreise. Preise und Öffnungszeiten immer aktuell auf der offiziellen Seite.",
    desc: "Die besten Ausflugsziele mit Kindern in der Schweiz: Museen, Zoos, Science Center, Burgen und Erlebnisse – nach Kanton, Alter und Wetter.",
    count: (n: number) => (n === 1 ? "1 Ausflugsziel" : `${n} Ausflugsziele`),
    fKind: "Art", fRain: "Bei Regen", rainOnly: "Nur Regenwetter-Ziele", any: "Alle",
    rain: "Bei Regen", rainYes: "gut geeignet (meist drinnen)", rainNo: "eher bei schönem Wetter",
    age: "Alter", stroller: "Kinderwagen", strollerYes: "geeignet", strollerNo: "schwierig", duration: "Zeitbedarf", where: "Ort", kind: "Art",
    website: "Preise & Öffnungszeiten", sourceNote: "Angaben aus den verlinkten Quellen, ohne Gewähr. Preise und Öffnungszeiten auf der offiziellen Website prüfen.",
    sources: "Quellen", kids: "Für Kinder besonders", events: "Nächste Angebote hier", hikes: "Wanderungen in der Nähe", more: "Weitere Ausflugsziele im Kanton",
    noResults: "Keine Ausflugsziele für diese Auswahl.",
  },
  fr: {
    inPlace: (n: string) => `Excursions avec des enfants : ${n}`,
    nav: "Excursions", title: "Excursions avec enfants en Suisse",
    lead: "Musées, zoos, centres scientifiques et activités que les enfants adorent. Avec âge, conseil par temps de pluie et accès. Prix et horaires toujours à jour sur le site officiel.",
    desc: "Les meilleures excursions avec enfants en Suisse : musées, zoos, centres scientifiques, châteaux et activités – par canton, âge et météo.",
    count: (n: number) => (n === 1 ? "1 excursion" : `${n} excursions`),
    fKind: "Type", fRain: "Par temps de pluie", rainOnly: "Seulement par temps de pluie", any: "Tous",
    rain: "Par temps de pluie", rainYes: "idéal (surtout à l’intérieur)", rainNo: "plutôt par beau temps",
    age: "Âge", stroller: "Poussette", strollerYes: "praticable", strollerNo: "difficile", duration: "Durée", where: "Lieu", kind: "Type",
    website: "Prix et horaires", sourceNote: "Informations tirées des sources indiquées, sans garantie. Vérifiez prix et horaires sur le site officiel.",
    sources: "Sources", kids: "Pour les enfants", events: "Prochaines activités ici", hikes: "Randonnées à proximité", more: "Autres excursions dans le canton",
    noResults: "Aucune excursion pour cette sélection.",
  },
  it: {
    inPlace: (n: string) => `Gite con bambini: ${n}`,
    nav: "Gite", title: "Gite con bambini in Svizzera",
    lead: "Musei, zoo, centri scientifici ed esperienze che piacciono ai bambini. Con età, consiglio per la pioggia e accesso. Prezzi e orari sempre aggiornati sul sito ufficiale.",
    desc: "Le migliori gite con bambini in Svizzera: musei, zoo, centri scientifici, castelli ed esperienze – per cantone, età e meteo.",
    count: (n: number) => (n === 1 ? "1 gita" : `${n} gite`),
    fKind: "Tipo", fRain: "Con la pioggia", rainOnly: "Solo mete per la pioggia", any: "Tutti",
    rain: "Con la pioggia", rainYes: "ideale (per lo più al coperto)", rainNo: "meglio con il bel tempo",
    age: "Età", stroller: "Passeggino", strollerYes: "adatto", strollerNo: "difficile", duration: "Durata", where: "Luogo", kind: "Tipo",
    website: "Prezzi e orari", sourceNote: "Dati tratti dalle fonti indicate, senza garanzia. Verificate prezzi e orari sul sito ufficiale.",
    sources: "Fonti", kids: "Per i bambini", events: "Prossime attività qui", hikes: "Escursioni nei dintorni", more: "Altre gite nel cantone",
    noResults: "Nessuna gita per questa selezione.",
  },
  en: {
    inPlace: (n: string) => `Days out with kids: ${n}`,
    nav: "Attractions", title: "Family attractions in Switzerland",
    lead: "Museums, zoos, science centres and experiences children love. With age, rainy-day tip and how to get there. Prices and opening hours always current on the official site.",
    desc: "The best attractions for children in Switzerland: museums, zoos, science centres, castles and experiences – by canton, age and weather.",
    count: (n: number) => (n === 1 ? "1 attraction" : `${n} attractions`),
    fKind: "Type", fRain: "Rainy day", rainOnly: "Rainy-day attractions only", any: "All",
    rain: "Rainy day", rainYes: "good (mostly indoors)", rainNo: "better in fine weather",
    age: "Age", stroller: "Pushchair", strollerYes: "suitable", strollerNo: "difficult", duration: "Time needed", where: "Location", kind: "Type",
    website: "Prices & opening hours", sourceNote: "Details taken from the linked sources, without guarantee. Check prices and opening hours on the official website.",
    sources: "Sources", kids: "Especially for children", events: "Upcoming activities here", hikes: "Hikes nearby", more: "More attractions in the canton",
    noResults: "No attractions for this selection.",
  },
} as const;
