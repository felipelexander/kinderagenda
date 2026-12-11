// Regionen um unsere eigenen Häuser (gleiche Mittelpunkte, Radien und Kantone wie kinderagenda.camp_regions).
// Daraus entstehen die Seiten „Familienferien in …“ und der Kasten „In der Nähe übernachten“ auf jedem
// Ausflugsziel, jeder Wanderung und jedem Termin, der in einer dieser Regionen liegt.
// Camp Schwarzsee und Camp Estavayer sind bewusst keine Region: Sie gehören nicht uns und werden nie verkauft.
import type { Lang } from "./types";
import { prefix } from "./i18n";
import { distKm } from "./attractions";

export type StayKey = "braunwald" | "grosser-st-bernhard" | "obersimmental" | "nendaz";

export interface StayRegion {
  key: StayKey;
  lat: number;
  lon: number;
  radiusKm: number;
  cantons: string[];
  /** Ort, ab dem gemessen wird */
  centre: string;
  /** „Braunwald und Glarnerland“ usw. */
  name: Record<Lang, string>;
  /** Unser Haus – nur Fakten, die in AccoHub bzw. auf der Zielseite stehen */
  house: { name: string; place: string; url: string; forFamilies: boolean };
}

export const STAY_REGIONS: StayRegion[] = [
  {
    key: "braunwald", lat: 46.941, lon: 8.999, radiusKm: 30, cantons: ["GL", "SG"], centre: "Braunwald",
    name: { de: "Braunwald und Glarnerland", fr: "Braunwald et le Glaris", it: "Braunwald e Glarona", en: "Braunwald and Glarus" },
    house: { name: "Family Hostel Braunwald", place: "Braunwald", url: "https://family-hostel.ch/region-braunwald", forFamilies: true },
  },
  {
    key: "grosser-st-bernhard", lat: 45.95, lon: 7.208, radiusKm: 30, cantons: ["VS"], centre: "Bourg-Saint-Pierre",
    name: { de: "Grosser St. Bernhard und Val d’Entremont", fr: "Grand-Saint-Bernard et Val d’Entremont", it: "Gran San Bernardo e Val d’Entremont", en: "Great St Bernard and Val d’Entremont" },
    house: { name: "Family Hostel St. Bernhard", place: "Bourg-Saint-Pierre / Liddes", url: "https://family-hostel.ch/region-st-bernhard", forFamilies: true },
  },
  {
    key: "obersimmental", lat: 46.508, lon: 7.398, radiusKm: 30, cantons: ["BE", "FR"], centre: "St. Stephan",
    name: { de: "Obersimmental und Saanenland", fr: "Haut-Simmental et Pays de Gessenay", it: "Alto Simmental e Saanenland", en: "Upper Simmental and Saanenland" },
    // Gruppenhaus, nur an Gruppen vermietet → Verweis auf die Lager-Seite von School Weeks
    house: { name: "Ferienlager Campogrande", place: "St. Stephan", url: "https://schoolweeks.frilingue.ch/de/schulreisen/obersimmental", forFamilies: false },
  },
  {
    key: "nendaz", lat: 46.153, lon: 7.313, radiusKm: 30, cantons: ["VS"], centre: "Siviez",
    name: { de: "Nendaz und 4 Vallées", fr: "Nendaz et les 4 Vallées", it: "Nendaz e 4 Vallées", en: "Nendaz and 4 Vallées" },
    house: { name: "Les Louerettes", place: "Siviez", url: "https://schoolweeks.frilingue.ch/de/schulreisen/nendaz", forFamilies: false },
  },
];

const SEG: Record<Lang, string> = { de: "familienferien", fr: "vacances-en-famille", it: "vacanze-in-famiglia", en: "family-holidays" };
export const STAY_SEG = SEG;
export const stayRegionPath = (lang: Lang, r: StayRegion) => `${prefix(lang)}/${SEG[lang]}/${r.key}`;

type Geo = { lat: number | null; lon: number | null; canton: string | null };
export const inRegion = (r: StayRegion, x: Geo) => !!x.canton && r.cantons.includes(x.canton) && distKm(r, x) <= r.radiusKm;
/** Nächste unserer Regionen für einen Eintrag mit Koordinaten, sonst null. */
export function stayNear(x: Geo): { region: StayRegion; km: number } | null {
  const hits = STAY_REGIONS.filter((r) => inRegion(r, x)).map((region) => ({ region, km: distKm(region, x) }));
  return hits.sort((a, b) => a.km - b.km)[0] ?? null;
}
export const regionsInCanton = (canton: string) => STAY_REGIONS.filter((r) => r.cantons.includes(canton));
export const roundKm = (km: number) => (km < 1 ? "< 1" : String(Math.round(km)));

export const ST = {
  de: {
    title: (n: string) => `Familienferien ${n}: Ausflüge und Wanderungen mit Kindern`,
    h1: (n: string) => `Familienferien in der Region ${n}`,
    desc: (n: string, a: number, h: number) => `${a} Ausflugsziele und ${h} Wanderungen für Familien in der Region ${n} – jedes auf der offiziellen Website geprüft, mit Distanz ab unserem Haus.`,
    intro: (n: string, c: string) => `Was kann man mit Kindern in der Region ${n} unternehmen? Hier stehen alle Ausflugsziele und Wanderungen, die FamilyMap auf den offiziellen Websites geprüft hat, nach Distanz ab ${c} sortiert.`,
    own: "Unser Haus in der Region",
    ownFamily: (h: string, p: string) => `In ${p} führen wir selbst ein Haus für Familien: das ${h}. Familien wohnen dort zusammen mit anderen Familien.`,
    ownGroup: (h: string, p: string) => `In ${p} vermieten wir das Gruppenhaus ${h} an Schulklassen und Gruppen – für Familien selbst ist es nicht buchbar.`,
    ownLinkFamily: "Zum Family Hostel", ownLinkGroup: "Zum Gruppenhaus",
    disclose: "Das Haus gehört zum selben Betreiber wie FamilyMap.",
    attractions: "Ausflugsziele", hikes: "Wanderungen", km: (k: string, c: string) => `${k} km ab ${c}`,
    others: "Weitere Regionen mit unseren Häusern",
    nearTitle: "In der Nähe übernachten",
    nearFamily: (h: string, k: string) => `${k} km von hier liegt unser ${h}. Familien wohnen dort zusammen mit anderen Familien.`,
    nearGroup: (h: string, k: string) => `${k} km von hier liegt unser Gruppenhaus ${h} – für Schulklassen und Gruppen.`,
    nearMore: (n: string) => `Mehr Ausflüge in der Region ${n}`,
    qWhat: (n: string) => `Was kann man mit Kindern in der Region ${n} machen?`,
    qRain: (n: string) => `Was tun bei Regen in der Region ${n}?`,
    qStroller: (n: string) => `Welche Wanderungen in der Region ${n} gehen mit dem Kinderwagen?`,
    qStay: (n: string) => `Wo übernachten Familien in der Region ${n}?`,
    aList: (xs: string[]) => `Zum Beispiel: ${xs.join(", ")}.`,
  },
  fr: {
    title: (n: string) => `Vacances en famille ${n} : excursions et randonnées avec enfants`,
    h1: (n: string) => `Vacances en famille – ${n}`,
    desc: (n: string, a: number, h: number) => `${a} excursions et ${h} randonnées pour les familles – ${n}. Chacune vérifiée sur le site officiel, avec la distance depuis notre maison.`,
    intro: (n: string, c: string) => `Que faire avec des enfants – ${n} ? Voici toutes les excursions et randonnées que FamilyMap a vérifiées sur les sites officiels, triées par distance depuis ${c}.`,
    own: "Notre maison dans la région",
    ownFamily: (h: string, p: string) => `À ${p}, nous tenons nous-mêmes une maison pour les familles : le ${h}. Les familles y logent avec d’autres familles.`,
    ownGroup: (h: string, p: string) => `À ${p}, nous louons la maison de groupe ${h} aux classes et aux groupes – elle n’est pas réservable par les familles.`,
    ownLinkFamily: "Vers le Family Hostel", ownLinkGroup: "Vers la maison de groupe",
    disclose: "La maison appartient au même exploitant que FamilyMap.",
    attractions: "Excursions", hikes: "Randonnées", km: (k: string, c: string) => `${k} km depuis ${c}`,
    others: "Autres régions avec nos maisons",
    nearTitle: "Dormir dans la région",
    nearFamily: (h: string, k: string) => `À ${k} km d’ici se trouve notre ${h}. Les familles y logent avec d’autres familles.`,
    nearGroup: (h: string, k: string) => `À ${k} km d’ici se trouve notre maison de groupe ${h} – pour les classes et les groupes.`,
    nearMore: (n: string) => `Plus d’excursions – ${n}`,
    qWhat: (n: string) => `Que faire avec des enfants – ${n} ?`,
    qRain: (n: string) => `Que faire quand il pleut – ${n} ?`,
    qStroller: (n: string) => `Quelles randonnées se font en poussette – ${n} ?`,
    qStay: (n: string) => `Où dormir en famille – ${n} ?`,
    aList: (xs: string[]) => `Par exemple : ${xs.join(", ")}.`,
  },
  it: {
    title: (n: string) => `Vacanze in famiglia ${n}: gite ed escursioni con bambini`,
    h1: (n: string) => `Vacanze in famiglia – ${n}`,
    desc: (n: string, a: number, h: number) => `${a} gite e ${h} escursioni per famiglie – ${n}. Ognuna verificata sul sito ufficiale, con la distanza dalla nostra casa.`,
    intro: (n: string, c: string) => `Cosa fare con i bambini – ${n}? Qui trovi tutte le gite ed escursioni che FamilyMap ha verificato sui siti ufficiali, ordinate per distanza da ${c}.`,
    own: "La nostra casa nella regione",
    ownFamily: (h: string, p: string) => `A ${p} gestiamo una casa per famiglie: il ${h}. Le famiglie vi alloggiano insieme ad altre famiglie.`,
    ownGroup: (h: string, p: string) => `A ${p} affittiamo la casa per gruppi ${h} a classi e gruppi – non è prenotabile dalle famiglie.`,
    ownLinkFamily: "Al Family Hostel", ownLinkGroup: "Alla casa per gruppi",
    disclose: "La casa appartiene allo stesso gestore di FamilyMap.",
    attractions: "Gite", hikes: "Escursioni", km: (k: string, c: string) => `${k} km da ${c}`,
    others: "Altre regioni con le nostre case",
    nearTitle: "Pernottare nei dintorni",
    nearFamily: (h: string, k: string) => `A ${k} km da qui c’è il nostro ${h}. Le famiglie vi alloggiano insieme ad altre famiglie.`,
    nearGroup: (h: string, k: string) => `A ${k} km da qui c’è la nostra casa per gruppi ${h} – per classi e gruppi.`,
    nearMore: (n: string) => `Altre gite – ${n}`,
    qWhat: (n: string) => `Cosa fare con i bambini – ${n}?`,
    qRain: (n: string) => `Cosa fare quando piove – ${n}?`,
    qStroller: (n: string) => `Quali escursioni si fanno con il passeggino – ${n}?`,
    qStay: (n: string) => `Dove dormire in famiglia – ${n}?`,
    aList: (xs: string[]) => `Per esempio: ${xs.join(", ")}.`,
  },
  en: {
    title: (n: string) => `Family holidays in ${n}: days out and hikes with kids`,
    h1: (n: string) => `Family holidays in ${n}`,
    desc: (n: string, a: number, h: number) => `${a} days out and ${h} hikes for families in ${n}, each checked on the official website, with the distance from our house.`,
    intro: (n: string, c: string) => `What can you do with children in ${n}? Here are all the days out and hikes FamilyMap has checked on the official websites, sorted by distance from ${c}.`,
    own: "Our house in the region",
    ownFamily: (h: string, p: string) => `In ${p} we run a house for families ourselves: the ${h}. Families stay there together with other families.`,
    ownGroup: (h: string, p: string) => `In ${p} we let the group house ${h} to school classes and groups – families cannot book it.`,
    ownLinkFamily: "Go to the Family Hostel", ownLinkGroup: "Go to the group house",
    disclose: "The house belongs to the same operator as FamilyMap.",
    attractions: "Days out", hikes: "Hikes", km: (k: string, c: string) => `${k} km from ${c}`,
    others: "Other regions with our houses",
    nearTitle: "Stay nearby",
    nearFamily: (h: string, k: string) => `Our ${h} is ${k} km from here. Families stay there together with other families.`,
    nearGroup: (h: string, k: string) => `Our group house ${h} is ${k} km from here – for school classes and groups.`,
    nearMore: (n: string) => `More days out in ${n}`,
    qWhat: (n: string) => `What can you do with children in ${n}?`,
    qRain: (n: string) => `What to do on a rainy day in ${n}?`,
    qStroller: (n: string) => `Which hikes in ${n} work with a pushchair?`,
    qStay: (n: string) => `Where can families stay in ${n}?`,
    aList: (xs: string[]) => `For example: ${xs.join(", ")}.`,
  },
} as const;
