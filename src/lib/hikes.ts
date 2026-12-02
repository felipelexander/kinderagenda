// Kinderwanderungen: Daten, Pfade und Texte. Routen sind ganzjährig, nicht datiert.
import { createClient } from "@supabase/supabase-js";
import type { Lang, Hike } from "./types";
import { prefix, slugify } from "./i18n";
import { IS_DEMO } from "./data";

let cache: Promise<Hike[]> | null = null;
export function loadHikes(): Promise<Hike[]> {
  cache ??= (async () => {
    const url = import.meta.env.PUBLIC_SUPABASE_URL, key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
    if (IS_DEMO || !url || !key) return [];
    const sb = createClient(url, key, { db: { schema: "kinderagenda" } });
    const { data, error } = await sb.from("hikes")
      .select("id,slug,name,canton,locality,start_point,end_point,transport_stop,distance_km,ascent_m,descent_m,duration_min,min_age,stroller_ok,season,highlights,highlights_fr,highlights_it,highlights_en,source_urls,stay_venue,stay_url,summary_de,summary_fr,summary_it,summary_en,lat,lon")
      .eq("status", "published").order("locality").order("duration_min", { nullsFirst: false });
    if (error) throw new Error(`Supabase hikes: ${error.message}`);
    return (data ?? []).map((h: any) => ({ ...h, distance_km: h.distance_km == null ? null : Number(h.distance_km) })) as Hike[];
  })();
  return cache;
}

export const HIKE_SEG: Record<Lang, string> = { de: "wanderungen", fr: "randonnees", it: "escursioni", en: "hikes" };
export const hikesPath = (lang: Lang) => `${prefix(lang)}/${HIKE_SEG[lang]}`;
export const hikesLocalityPath = (lang: Lang, loc: string) => `${hikesPath(lang)}/${slugify(loc)}`;
export const hikePath = (lang: Lang, h: Hike) => `${hikesLocalityPath(lang, h.locality)}/${h.slug}`;
export const hikeSummary = (h: Hike, lang: Lang) => h[`summary_${lang}`];
export const hikeHasLang = (h: Hike, lang: Lang) => !!hikeSummary(h, lang);

export function formatDuration(lang: Lang, min: number | null) {
  if (min == null) return null;
  const h = Math.floor(min / 60), m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
}
const num = (lang: Lang, n: number) => n.toLocaleString(`${lang}-CH`, { maximumFractionDigits: 2 });
export const formatKm = (lang: Lang, km: number | null) => (km == null ? null : `${num(lang, km)} km`);

export const HT = {
  de: {
    nav: "Wanderungen", title: "Kinderwanderungen in der Schweiz",
    lead: "Kurze und mittlere Wanderungen, die Kindern Spass machen – mit Länge, Höhenmetern, Gehzeit und ÖV-Haltestelle. Alle Zahlen stammen aus offiziellen Quellen.",
    desc: "Familienwanderungen mit Kindern: Themenwege, Seen, Feuerstellen. Mit Länge, Höhenmetern, Gehzeit, Alter und Anreise mit dem ÖV.",
    locH1: (n: string) => `Wanderungen mit Kindern in ${n}`,
    locDesc: (n: string) => `Familienfreundliche Wanderungen rund um ${n}: Länge, Höhenmeter, Gehzeit und Tipps für Kinder.`,
    count: (n: number) => (n === 1 ? "1 Wanderung" : `${n} Wanderungen`),
    distance: "Länge", ascent: "Aufstieg", descent: "Abstieg", duration: "Gehzeit", age: "Alter", stroller: "Kinderwagen",
    strollerYes: "geeignet", strollerNo: "nicht geeignet", from: (n: number) => `ab ${n} Jahren`,
    start: "Start", end: "Ziel", loop: "Rundweg", stop: "ÖV-Haltestelle", season: "Saison", kids: "Für Kinder unterwegs",
    sources: "Quellen", sourceNote: "Angaben aus den verlinkten Quellen, ohne Gewähr. Wege und Verhältnisse vor Ort prüfen.",
    sbb: "Anreise mit dem ÖV", stayTitle: "Übernachten in der Nähe", stayCta: "Zum Haus",
    stayOwn: "Transparenz: Das ist unser eigenes Haus.", suggest: "Wanderung vorschlagen", suggestLead: "Kennst du eine Wanderung, die Kindern gefällt? Schick sie uns.",
    all: "Alle Wanderungen", more: "Weitere Wanderungen in der Nähe", events: "Angebote für Kinder in",
  },
  fr: {
    nav: "Randonnées", title: "Randonnées avec enfants en Suisse",
    lead: "Des randonnées courtes et moyennes que les enfants adorent – avec longueur, dénivelé, temps de marche et arrêt de transports publics. Tous les chiffres proviennent de sources officielles.",
    desc: "Randonnées en famille avec enfants : sentiers à thème, lacs, foyers. Avec longueur, dénivelé, temps de marche, âge et accès en transports publics.",
    locH1: (n: string) => `Randonnées avec enfants à ${n}`,
    locDesc: (n: string) => `Randonnées adaptées aux familles autour de ${n} : longueur, dénivelé, temps de marche et conseils pour les enfants.`,
    count: (n: number) => (n === 1 ? "1 randonnée" : `${n} randonnées`),
    distance: "Longueur", ascent: "Montée", descent: "Descente", duration: "Temps de marche", age: "Âge", stroller: "Poussette",
    strollerYes: "praticable", strollerNo: "non praticable", from: (n: number) => `dès ${n} ans`,
    start: "Départ", end: "Arrivée", loop: "Boucle", stop: "Arrêt TP", season: "Saison", kids: "Pour les enfants en chemin",
    sources: "Sources", sourceNote: "Informations tirées des sources indiquées, sans garantie. Vérifiez l’état des chemins sur place.",
    sbb: "Y aller en transports publics", stayTitle: "Dormir à proximité", stayCta: "Voir la maison",
    stayOwn: "Transparence : c’est notre propre maison.", suggest: "Proposer une randonnée", suggestLead: "Vous connaissez une randonnée que les enfants aiment ? Envoyez-la-nous.",
    all: "Toutes les randonnées", more: "Autres randonnées à proximité", events: "Activités pour enfants à",
  },
  it: {
    nav: "Escursioni", title: "Escursioni con bambini in Svizzera",
    lead: "Escursioni brevi e medie che piacciono ai bambini – con lunghezza, dislivello, tempo di percorrenza e fermata dei mezzi pubblici. Tutti i dati provengono da fonti ufficiali.",
    desc: "Escursioni in famiglia con bambini: sentieri tematici, laghi, focolari. Con lunghezza, dislivello, tempo di percorrenza, età e accesso con i mezzi pubblici.",
    locH1: (n: string) => `Escursioni con bambini a ${n}`,
    locDesc: (n: string) => `Escursioni adatte alle famiglie intorno a ${n}: lunghezza, dislivello, tempo di percorrenza e consigli per i bambini.`,
    count: (n: number) => (n === 1 ? "1 escursione" : `${n} escursioni`),
    distance: "Lunghezza", ascent: "Salita", descent: "Discesa", duration: "Tempo di percorrenza", age: "Età", stroller: "Passeggino",
    strollerYes: "adatto", strollerNo: "non adatto", from: (n: number) => `da ${n} anni`,
    start: "Partenza", end: "Arrivo", loop: "Percorso ad anello", stop: "Fermata TP", season: "Stagione", kids: "Per i bambini lungo il percorso",
    sources: "Fonti", sourceNote: "Dati tratti dalle fonti indicate, senza garanzia. Verificate le condizioni sul posto.",
    sbb: "Arrivare con i mezzi pubblici", stayTitle: "Pernottare nei dintorni", stayCta: "Vai alla casa",
    stayOwn: "Trasparenza: è la nostra casa.", suggest: "Proponi un’escursione", suggestLead: "Conosci un’escursione che piace ai bambini? Mandacela.",
    all: "Tutte le escursioni", more: "Altre escursioni nei dintorni", events: "Attività per bambini a",
  },
  en: {
    nav: "Hikes", title: "Hikes with children in Switzerland",
    lead: "Short and moderate hikes children enjoy – with distance, ascent, walking time and public transport stop. All figures come from official sources.",
    desc: "Family hikes with children: themed trails, lakes, fire pits. With distance, ascent, walking time, age and public transport access.",
    locH1: (n: string) => `Hikes with children in ${n}`,
    locDesc: (n: string) => `Family-friendly hikes around ${n}: distance, ascent, walking time and tips for children.`,
    count: (n: number) => (n === 1 ? "1 hike" : `${n} hikes`),
    distance: "Distance", ascent: "Ascent", descent: "Descent", duration: "Walking time", age: "Age", stroller: "Pushchair",
    strollerYes: "suitable", strollerNo: "not suitable", from: (n: number) => `from ${n} years`,
    start: "Start", end: "Finish", loop: "Loop", stop: "Public transport stop", season: "Season", kids: "For children along the way",
    sources: "Sources", sourceNote: "Details taken from the linked sources, without guarantee. Check trail conditions locally.",
    sbb: "Get there by public transport", stayTitle: "Stay nearby", stayCta: "See the house",
    stayOwn: "Transparency: this is our own house.", suggest: "Suggest a hike", suggestLead: "Know a hike children love? Send it to us.",
    all: "All hikes", more: "More hikes nearby", events: "Activities for children in",
  },
} as const;
