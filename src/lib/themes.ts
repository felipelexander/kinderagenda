// Themenseiten (SEO): Regenwetter, Weihnachten, Winter. Inhalte werden aus Ausflugszielen, Wanderungen und Terminen
// gefiltert – keine eigenen Daten. Zu wenig Inhalt (< 3 Einträge) → noindex, Seite bleibt aber erreichbar.
import type { Lang, EventItem, Hike, Attraction } from "./types";
import { prefix } from "./i18n";
import { attractionsPath } from "./attractions";

export type ThemeKey = "rain" | "christmas" | "winter";
export const THEMES: ThemeKey[] = ["rain", "christmas", "winter"];

const SEG: Record<ThemeKey, Record<Lang, string>> = {
  rain: { de: "regenwetter", fr: "temps-de-pluie", it: "pioggia", en: "rainy-day" },
  christmas: { de: "weihnachten", fr: "noel", it: "natale", en: "christmas" },
  winter: { de: "winter", fr: "hiver", it: "inverno", en: "winter" },
};
export const SEGS = SEG;
// Regenwetter hängt unter den Ausflugszielen, die saisonalen Seiten liegen oben
export const themePath = (lang: Lang, k: ThemeKey) => (k === "rain" ? `${attractionsPath(lang)}/${SEG.rain[lang]}` : `${prefix(lang)}/${SEG[k][lang]}`);

const XMAS = /weihnacht|advent|samichlaus|nikolaus|christkind|krippe|grittib|lebkuchen|guetzli|noël|noel|saint-nicolas|st-nicolas|biscôme|natale|avvento|babbo|presepe|christmas|santa/i;
const WINTER = /schlitt|\bski|snowboard|schnee|eislauf|schlittschuh|eisbahn|iglu|luge|patin|neige|raquette|slitt|pattin|\bneve\b|ciaspol|snow|skating|sledg|\bwinter(?!thur)|hiver|inverno/i; // nicht: Winterthur, Genève
// von Natur aus drinnen; ausdrücklich "eher bei schönem Wetter" (rain_ok = false) bleibt draussen
const INDOOR = new Set(["museum", "science", "indoor"]);
const evText = (e: EventItem, lang: Lang) => `${e.title} ${e[`summary_${lang}`] ?? ""}`;

export function themeItems(k: ThemeKey, lang: Lang, d: { events: EventItem[]; hikes: Hike[]; attractions: Attraction[] }) {
  if (k === "rain") return { events: [], hikes: [], attractions: d.attractions.filter((a) => a.rain_ok === true || (a.rain_ok == null && INDOOR.has(a.kind))) };
  if (k === "christmas") return { events: d.events.filter((e) => XMAS.test(evText(e, lang))), hikes: [], attractions: [] };
  return {
    events: d.events.filter((e) => WINTER.test(evText(e, lang)) && !XMAS.test(evText(e, lang))),
    hikes: d.hikes.filter((h) => WINTER.test(`${h.name} ${h.season ?? ""}`)),
    attractions: d.attractions.filter((a) => a.kind === "bath" || a.kind === "indoor" || (a.rain_ok && a.kind === "science")),
  };
}

type Txt = { nav: string; title: string; h1: string; desc: string; intro: string[]; events: string; hikes: string; attractions: string; empty: string };
export const THT: Record<ThemeKey, Record<Lang, Txt>> = {
  rain: {
    de: { nav: "Bei Regen", title: "Ausflüge mit Kindern bei Regen", h1: "Regenwetter-Ausflüge mit Kindern",
      desc: "Was tun mit Kindern bei Regen? Museen, Science Center, Hallenbäder und Indoor-Spielplätze in der ganzen Schweiz – nach Kanton.",
      intro: ["Regen muss keinen Familientag verderben. Hier stehen Ausflugsziele, die überwiegend drinnen stattfinden: Museen zum Anfassen, Science Center, Bäder und Indoor-Spielwelten.", "Alle Angaben stammen von den offiziellen Websites. Öffnungszeiten und Preise bitte vor dem Ausflug dort prüfen."],
      events: "", hikes: "", attractions: "Ausflugsziele für Regentage", empty: "Noch keine Einträge." },
    fr: { nav: "Par temps de pluie", title: "Sorties avec des enfants quand il pleut", h1: "Sorties avec des enfants par temps de pluie",
      desc: "Que faire avec des enfants quand il pleut ? Musées, centres scientifiques, piscines et aires de jeux couvertes dans toute la Suisse.",
      intro: ["La pluie ne doit pas gâcher une journée en famille. Voici des excursions qui se passent surtout à l'intérieur : musées interactifs, centres scientifiques, piscines et espaces de jeux.", "Toutes les informations proviennent des sites officiels. Vérifie les horaires et les prix avant de partir."],
      events: "", hikes: "", attractions: "Excursions pour les jours de pluie", empty: "Pas encore d'entrées." },
    it: { nav: "Con la pioggia", title: "Gite con bambini quando piove", h1: "Gite con bambini nei giorni di pioggia",
      desc: "Cosa fare con i bambini quando piove? Musei, centri scientifici, piscine e parchi giochi al coperto in tutta la Svizzera.",
      intro: ["La pioggia non deve rovinare una giornata in famiglia. Ecco mete che si svolgono soprattutto al chiuso: musei interattivi, centri scientifici, piscine e spazi gioco.", "Tutte le informazioni provengono dai siti ufficiali. Controlla orari e prezzi prima di partire."],
      events: "", hikes: "", attractions: "Gite per i giorni di pioggia", empty: "Ancora nessuna voce." },
    en: { nav: "Rainy day", title: "Rainy-day days out with kids", h1: "Rainy-day ideas with kids in Switzerland",
      desc: "What to do with kids when it rains? Museums, science centres, pools and indoor play across Switzerland – by canton.",
      intro: ["Rain doesn't have to spoil a family day. These places are mostly indoors: hands-on museums, science centres, pools and indoor play.", "All details come from the official websites. Please check opening hours and prices there before you go."],
      events: "", hikes: "", attractions: "Places for rainy days", empty: "No entries yet." },
  },
  christmas: {
    de: { nav: "Weihnachten", title: "Weihnachten mit Kindern: Advent, Samichlaus & Märkte", h1: "Weihnachten und Advent mit Kindern",
      desc: "Samichlaus, Adventsbasteln, Weihnachtsmärkte und Krippenspiele für Kinder in der Schweiz – alle Termine im Überblick.",
      intro: ["Samichlaus-Besuche, Guetzli backen, Kerzenziehen, Krippenspiele: Hier stehen die Termine rund um Advent und Weihnachten, die sich an Kinder und Familien richten.", "Die Liste wird täglich aus den Quellen der Veranstalter aktualisiert. Anmeldung und Preise immer beim Veranstalter prüfen."],
      events: "Termine im Advent", hikes: "", attractions: "", empty: "Im Moment stehen keine Weihnachtstermine an. Die Seite füllt sich ab November." },
    fr: { nav: "Noël", title: "Noël avec des enfants : Avent, Saint-Nicolas et marchés", h1: "Noël et l'Avent avec des enfants",
      desc: "Saint-Nicolas, bricolages de l'Avent, marchés de Noël et spectacles pour enfants en Suisse – toutes les dates.",
      intro: ["Visite de Saint-Nicolas, biscuits, bougies, contes et spectacles : voici les activités de l'Avent et de Noël pensées pour les enfants et les familles.", "La liste est mise à jour chaque jour à partir des sources des organisateurs. Vérifie l'inscription et les prix auprès d'eux."],
      events: "Dates de l'Avent", hikes: "", attractions: "", empty: "Aucune activité de Noël pour le moment. La page se remplit dès novembre." },
    it: { nav: "Natale", title: "Natale con i bambini: Avvento, San Nicolao e mercatini", h1: "Natale e Avvento con i bambini",
      desc: "San Nicolao, lavoretti dell'Avvento, mercatini di Natale e spettacoli per bambini in Svizzera – tutte le date.",
      intro: ["Visita di San Nicolao, biscotti, candele, presepi e spettacoli: ecco le attività dell'Avvento e di Natale pensate per bambini e famiglie.", "L'elenco viene aggiornato ogni giorno dalle fonti degli organizzatori. Controlla iscrizione e prezzi presso di loro."],
      events: "Date dell'Avvento", hikes: "", attractions: "", empty: "Al momento non ci sono attività natalizie. La pagina si riempie da novembre." },
    en: { nav: "Christmas", title: "Christmas with kids: Advent, St Nicholas & markets", h1: "Christmas and Advent with kids",
      desc: "St Nicholas visits, Advent crafts, Christmas markets and nativity plays for children in Switzerland – all dates.",
      intro: ["St Nicholas visits, biscuit baking, candle dipping, nativity plays: here are the Advent and Christmas events aimed at children and families.", "The list is updated daily from the organisers' sources. Always check registration and prices with the organiser."],
      events: "Advent dates", hikes: "", attractions: "", empty: "No Christmas events right now. The page fills up from November." },
  },
  winter: {
    de: { nav: "Winter", title: "Winter mit Kindern: Schlitteln, Eis & Ausflüge", h1: "Winterausflüge mit Kindern",
      desc: "Schlitteln, Eislaufen, Winterwanderungen und warme Ausflugsziele für Familien in der Schweiz.",
      intro: ["Schnee, Eis und kurze Tage: Hier findest du Winter-Termine für Kinder, Winterwanderungen und Ausflugsziele, die auch bei Kälte Spass machen – Bäder, Indoor-Spielwelten und Science Center.", "Bei Schnee- und Eisangeboten vorher die aktuellen Verhältnisse auf der offiziellen Seite prüfen."],
      events: "Winter-Termine", hikes: "Winterwanderungen", attractions: "Warm bleiben: Bäder & Indoor", empty: "Noch keine Wintereinträge." },
    fr: { nav: "Hiver", title: "L'hiver avec des enfants : luge, glace et sorties", h1: "Sorties d'hiver avec des enfants",
      desc: "Luge, patinage, randonnées d'hiver et sorties au chaud pour les familles en Suisse.",
      intro: ["Neige, glace et journées courtes : voici des activités d'hiver pour enfants, des randonnées hivernales et des excursions agréables même par le froid – piscines, espaces de jeux couverts et centres scientifiques.", "Pour la neige et la glace, vérifie les conditions actuelles sur le site officiel."],
      events: "Activités d'hiver", hikes: "Randonnées d'hiver", attractions: "Au chaud : piscines et jeux couverts", empty: "Pas encore d'entrées d'hiver." },
    it: { nav: "Inverno", title: "Inverno con i bambini: slitta, ghiaccio e gite", h1: "Gite invernali con i bambini",
      desc: "Slitta, pattinaggio, escursioni invernali e mete al caldo per famiglie in Svizzera.",
      intro: ["Neve, ghiaccio e giornate corte: ecco attività invernali per bambini, escursioni invernali e mete piacevoli anche col freddo – piscine, giochi al coperto e centri scientifici.", "Per neve e ghiaccio, controlla le condizioni attuali sul sito ufficiale."],
      events: "Attività invernali", hikes: "Escursioni invernali", attractions: "Al caldo: piscine e giochi al coperto", empty: "Ancora nessuna voce invernale." },
    en: { nav: "Winter", title: "Winter with kids: sledging, ice & days out", h1: "Winter days out with kids",
      desc: "Sledging, ice skating, winter walks and warm days out for families in Switzerland.",
      intro: ["Snow, ice and short days: here are winter events for kids, winter walks and places that are fun even in the cold – pools, indoor play and science centres.", "For snow and ice activities, check current conditions on the official website first."],
      events: "Winter events", hikes: "Winter walks", attractions: "Stay warm: pools & indoor play", empty: "No winter entries yet." },
  },
};
