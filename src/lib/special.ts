// Themenseiten aus Philipps Liste vom 11.12.2026: Kindergeburtstag, Ferienlager & Camps, Mit Teenagern.
// Wie themes.ts: nur gefiltert aus vorhandenen, geprüften Daten – keine eigenen Inhalte, keine Vermutungen.
import type { Lang, EventItem, Attraction } from "./types";
import { prefix } from "./i18n";

export type SpecialKey = "birthday" | "camps" | "teens";
export const SPECIALS: SpecialKey[] = ["birthday", "camps", "teens"];
export const SP_SEG: Record<SpecialKey, Record<Lang, string>> = {
  birthday: { de: "kindergeburtstag", fr: "anniversaire-enfant", it: "compleanno-bambini", en: "kids-birthday" },
  camps: { de: "ferienlager", fr: "camps-de-vacances", it: "campi-vacanze", en: "holiday-camps" },
  teens: { de: "teenager", fr: "ados", it: "adolescenti", en: "teens" },
};
export const specialPath = (lang: Lang, k: SpecialKey) => `${prefix(lang)}/${SP_SEG[k][lang]}`;

// Ferienlager: Kategorie Sprachcamp oder ein eindeutiges Lager-Wort im Titel/Text. Einzelne Ferienpass-Kurse sind keine Lager.
const CAMP = /(lager|camps?)\b|colonies? de vacances|camps? de vacances|camps? d'été|camps? de jour|centres? aérés?|campo estivo|campi estivi|colonia estiva/i; // Sportlager, Jugendsportcamp, Daycamp …
const CAMP_TEXT = /\b(ferienlager|sommerlager|sportlager|skilager|jugendsportcamps?|daycamps?|feriencamps?|sprachcamps?|tageslager)\b|colonies? de vacances|camps? de vacances|campo estivo|campi estivi/i;
export const isCamp = (e: EventItem, lang: Lang) =>
  e.categories.includes("sprachcamp") || CAMP.test(e.title) || CAMP_TEXT.test(e[`summary_${lang}`] ?? ""); // «Lager» im Text heisst oft Vorratslager

// Art eines Ferienangebots (Filter auf /ferienlager, 11.12.2026). Ein Angebot kann mehrere Arten haben.
// Ohne Treffer bleibt es nur unter «Alle» – lieber unsortiert als falsch eingeordnet.
export type CampType = "overnight" | "day" | "family" | "language" | "sport";
export const CAMP_TYPES: CampType[] = ["overnight", "day", "family", "language", "sport"];
const CT: Record<CampType, RegExp> = {
  day: /day ?camps?|tageslager|tagescamps?|camps? de jour|centres? aérés?|campo diurno|campi diurni|ferienbetreuung/i,
  family: /famil|famille|famiglia|eltern und kinder|parents et enfants/i,
  language: /sprach|language|lingu|langue|englisch|french camp|deutschkurs/i,
  sport: /sport|\bski|snowboard|kletter|klettern|escalade|polysport|j\+s|fussball|football|calcio|tennis|reit|équitation|schwimm|natation|bike|velo|vtt|judo|tanz|danse/i,
  overnight: /(lager)\b|colonies? de vacances|camps? de vacances|campo estivo|campi estivi|colonia estiva|übernachtung|nuitées?|pernott/i,
};
export function campTypes(e: EventItem, lang: Lang): CampType[] {
  // Nur der Titel: die Zusammenfassungen gibt es je Sprache, und ein Text über Familienwochen erwähnt oft das Daycamp.
  // So bekommt ein Angebot in allen Sprachen dieselbe Art.
  const title = e.title;
  void lang;
  const out = new Set<CampType>();
  if (CT.day.test(title)) out.add("day");
  if (CT.family.test(title)) out.add("family"); // nur Titel: «Familie» steht in vielen Texten über Kinderangebote
  if (e.categories.includes("sprachcamp") || CT.language.test(title)) out.add("language");
  if (CT.sport.test(title)) out.add("sport");
  if (!out.has("day") && !out.has("family") && CT.overnight.test(title)) out.add("overnight");
  return [...out];
}
export const CAMP_TYPE_NAME: Record<CampType, Record<Lang, string>> = {
  overnight: { de: "Lager mit Übernachtung", fr: "Camps avec nuitées", it: "Campi con pernottamento", en: "Overnight camps" },
  day: { de: "Day Camps", fr: "Camps de jour", it: "Campi diurni", en: "Day camps" },
  family: { de: "Family Camps", fr: "Camps en famille", it: "Campi per famiglie", en: "Family camps" },
  language: { de: "Sprachcamps", fr: "Camps linguistiques", it: "Campi linguistici", en: "Language camps" },
  sport: { de: "Sportcamps", fr: "Camps sportifs", it: "Campi sportivi", en: "Sports camps" },
};
export const ALL_LABEL: Record<Lang, string> = { de: "Alle", fr: "Tous", it: "Tutti", en: "All" };
export const FAMILY_HOLIDAYS: Record<Lang, string> = { de: "Familienferien in den Bergen", fr: "Vacances en famille à la montagne", it: "Vacanze in famiglia in montagna", en: "Family holidays in the mountains" };

// Teenager: ausdrücklich ab 10 Jahren (oder ab 9 und bis mindestens 14) – fehlende Altersangabe zählt nicht
export const isTeenEvent = (e: EventItem) => (e.age_min != null && e.age_min >= 10) || (e.age_min != null && e.age_min >= 9 && e.age_max != null && e.age_max >= 14);
// Ausflugsziele: ab 10 Jahren, oder der Name sagt klar, dass es um Klettern, Escape Room, Lasertag, Kart … geht.
// Nur der Name zählt (Texte von Indoor-Spielplätzen nennen oft «Kletterwand» für Kleine); nicht wenn bis höchstens 12.
const TEEN = /escape|laser ?tag|\bgo-?karts?\b|\bkart(ing|bahn|halle)?\b|boulder|kletterhalle|klettern|climb|escalade|arrampic|seilpark|parc aventure|adventure park|parco avventura|ninja|\bvr\b|virtual reality|wakeboard|\bsurf(en|ing)?\b|\bbob(bahn|run)?\b/i;
export const isTeenAttraction = (a: Attraction, _lang: Lang) =>
  !(a.age_max != null && a.age_max <= 12) && ((a.age_min != null && a.age_min >= 10) || TEEN.test(a.name));

export const hasBirthday = (a: Attraction) => a.birthday_info?.offer === true;

type Txt = { nav: string; title: string; h1: string; desc: string; intro: string[]; events: string; attractions: string; empty: string; extra?: string };
export const SPT: Record<SpecialKey, Record<Lang, Txt>> = {
  birthday: {
    de: { nav: "Kindergeburtstag", title: "Kindergeburtstag feiern: Angebote von Ausflugszielen in der Schweiz", h1: "Kindergeburtstag feiern – wo es Angebote gibt",
      desc: "Zoos, Museen, Indoor-Spielplätze und Erlebnisorte mit Kindergeburtstags-Angebot in der Schweiz: was dazugehört, Preis und Anmeldung – nach Kanton.",
      intro: ["Hier stehen Ausflugsziele, die auf ihrer offiziellen Website ausdrücklich Kindergeburtstage anbieten – mit Preis und Inhalt, wenn sie dort stehen. Wir prüfen die Seiten laufend; die Liste wird jede Woche länger.", "Preise und freie Termine bitte immer direkt beim Anbieter prüfen und dort buchen."],
      events: "", attractions: "Ausflugsziele mit Geburtstagsangebot", empty: "Wir prüfen die Ausflugsziele gerade – die ersten Angebote erscheinen in den nächsten Tagen.", extra: "Buchen" },
    fr: { nav: "Anniversaire", title: "Fêter l'anniversaire d'un enfant : offres d'excursions en Suisse", h1: "Anniversaire d'enfant – où fêter",
      desc: "Zoos, musées, jeux couverts et lieux d'aventure avec une offre d'anniversaire pour enfants en Suisse : contenu, prix et réservation – par canton.",
      intro: ["Voici les lieux d'excursion qui proposent explicitement des anniversaires d'enfants sur leur site officiel – avec prix et contenu lorsqu'ils y figurent. Nous vérifions les sites en continu ; la liste s'allonge chaque semaine.", "Vérifie toujours les prix et les dates libres directement auprès du lieu et réserve chez lui."],
      events: "", attractions: "Lieux avec offre d'anniversaire", empty: "Nous vérifions les lieux en ce moment – les premières offres apparaissent ces prochains jours.", extra: "Réserver" },
    it: { nav: "Compleanno", title: "Festeggiare il compleanno dei bambini: offerte in Svizzera", h1: "Compleanno dei bambini – dove festeggiare",
      desc: "Zoo, musei, giochi al coperto e luoghi d'avventura con offerta per compleanni di bambini in Svizzera: contenuto, prezzo e prenotazione – per cantone.",
      intro: ["Ecco le mete che sul loro sito ufficiale offrono esplicitamente feste di compleanno per bambini – con prezzo e contenuto quando sono indicati. Controlliamo i siti di continuo; l'elenco cresce ogni settimana.", "Controlla sempre prezzi e date libere direttamente presso la meta e prenota lì."],
      events: "", attractions: "Mete con offerta compleanno", empty: "Stiamo controllando le mete – le prime offerte appariranno nei prossimi giorni.", extra: "Prenota" },
    en: { nav: "Kids' birthday", title: "Kids' birthday parties: venues with packages in Switzerland", h1: "Kids' birthday parties – where to celebrate",
      desc: "Zoos, museums, indoor play and adventure venues offering children's birthday parties in Switzerland: what's included, price and booking – by canton.",
      intro: ["These venues explicitly offer children's birthday parties on their official website – with price and contents where stated there. We check the websites continuously; the list grows every week.", "Always check prices and free dates with the venue and book directly with them."],
      events: "", attractions: "Venues with a birthday package", empty: "We are checking the venues right now – the first offers will appear in the next few days.", extra: "Book" },
  },
  camps: {
    de: { nav: "Ferien & Camps", title: "Ferienlager, Day Camps, Family Camps & Sprachcamps in der Schweiz", h1: "Ferienlager und Camps",
      desc: "Sommerlager, Sportcamps, Sprachcamps, Tageslager und Feriencamps für Kinder und Jugendliche in der Schweiz – mit Daten und Anmeldung.",
      intro: ["Lager, Tagescamps und Sprachcamps: hier stehen die Ferienangebote mit Datum, die wir bei Veranstaltern gefunden haben. Viele Lager sind früh ausgebucht – Anmeldeschluss beim Veranstalter prüfen.", "Für Lager mit Übernachtung lohnt sich auch ein Blick auf Pfadi, Jungwacht Blauring und J+S-Lager der Vereine in deiner Gemeinde."],
      events: "Lager und Camps mit Datum", attractions: "", empty: "Im Moment stehen keine Lager an. Die meisten Sommerlager werden ab Februar ausgeschrieben.", extra: "Eigene Angebote (frilingue)" },
    fr: { nav: "Vacances & camps", title: "Camps de vacances, camps de jour et camps en famille en Suisse", h1: "Camps de vacances",
      desc: "Camps d'été, camps sportifs, camps linguistiques, et camps de jour pour enfants et ados en Suisse – dates et inscription.",
      intro: ["Camps, camps de jour et camps linguistiques : voici les offres de vacances avec date trouvées chez les organisateurs. Beaucoup de camps sont vite complets – vérifie le délai d'inscription.", "Pour les camps avec nuitées, regarde aussi les scouts et les camps J+S des sociétés de ta commune."],
      events: "Camps avec dates", attractions: "", empty: "Aucun camp pour le moment. La plupart des camps d'été sont publiés dès février.", extra: "Nos propres offres (frilingue)" },
    it: { nav: "Vacanze e campi", title: "Campi vacanze, campi diurni e campi per famiglie in Svizzera", h1: "Campi vacanze",
      desc: "Campi estivi, campi sportivi, campi linguistici, e campi diurni per bambini e ragazzi in Svizzera – date e iscrizione.",
      intro: ["Campi, campi diurni e campi linguistici: ecco le offerte con data trovate presso gli organizzatori. Molti campi si riempiono presto – controlla il termine d'iscrizione.", "Per i campi con pernottamento vale la pena guardare anche gli scout e i campi G+S delle società del tuo comune."],
      events: "Campi con date", attractions: "", empty: "Al momento nessun campo. La maggior parte dei campi estivi viene pubblicata da febbraio.", extra: "Le nostre offerte (frilingue)" },
    en: { nav: "Holidays & camps", title: "Holiday camps, day camps & family camps in Switzerland", h1: "Holiday camps",
      desc: "Summer camps, sports camps, language camps, and day camps for children and teens in Switzerland – dates and registration.",
      intro: ["Camps, day camps and language camps: these are the holiday offers with dates we found at organisers. Many camps fill up early – check the registration deadline.", "For overnight camps, also look at the scouts and the J+S camps run by clubs in your municipality."],
      events: "Camps with dates", attractions: "", empty: "No camps right now. Most summer camps are announced from February.", extra: "Our own offers (frilingue)" },
  },
  teens: {
    de: { nav: "Mit Teenagern", title: "Ausflüge mit Teenagern in der Schweiz", h1: "Mit Teenagern unterwegs",
      desc: "Was tun mit Teenagern? Kletterhallen, Escape Rooms, Seilparks, Skateparks, Pumptracks und Kurse ab 10 Jahren in der Schweiz.",
      intro: ["Für alle, denen der Spielplatz zu klein geworden ist: Ausflugsziele und Kurse ab etwa 10 Jahren, dazu Skateparks und Pumptracks in jedem Kanton.", "Altersangaben stammen von den Anbietern. Bei Kursen und Sportangeboten bitte vorher Anmeldung und Ausrüstung prüfen."],
      events: "Kurse und Termine ab 10 Jahren", attractions: "Ausflugsziele für Ältere", empty: "Noch keine Einträge.", extra: "Skateparks und Pumptracks nach Kanton" },
    fr: { nav: "Avec des ados", title: "Sorties avec des ados en Suisse", h1: "Sorties avec des ados",
      desc: "Que faire avec des ados ? Salles d'escalade, escape rooms, parcs aventure, skateparks, pumptracks et cours dès 10 ans en Suisse.",
      intro: ["Pour ceux que la place de jeux n'amuse plus : excursions et cours dès 10 ans environ, plus les skateparks et pumptracks de chaque canton.", "Les âges indiqués viennent des organisateurs. Pour les cours et activités sportives, vérifie l'inscription et l'équipement."],
      events: "Cours et activités dès 10 ans", attractions: "Excursions pour les plus grands", empty: "Pas encore d'entrées.", extra: "Skateparks et pumptracks par canton" },
    it: { nav: "Con adolescenti", title: "Gite con adolescenti in Svizzera", h1: "In giro con gli adolescenti",
      desc: "Cosa fare con gli adolescenti? Palestre d'arrampicata, escape room, parchi avventura, skatepark, pumptrack e corsi dai 10 anni in Svizzera.",
      intro: ["Per chi è ormai troppo grande per il parco giochi: mete e corsi a partire da circa 10 anni, più skatepark e pumptrack in ogni cantone.", "Le età indicate provengono dagli organizzatori. Per corsi e sport controlla iscrizione e attrezzatura."],
      events: "Corsi e attività dai 10 anni", attractions: "Mete per i più grandi", empty: "Ancora nessuna voce.", extra: "Skatepark e pumptrack per cantone" },
    en: { nav: "With teens", title: "Days out with teenagers in Switzerland", h1: "Days out with teenagers",
      desc: "What to do with teenagers? Climbing gyms, escape rooms, rope parks, skate parks, pump tracks and courses from age 10 in Switzerland.",
      intro: ["For kids who have outgrown the playground: places and courses from around age 10, plus skate parks and pump tracks in every canton.", "Ages come from the organisers. For courses and sports, please check registration and equipment first."],
      events: "Courses and events from age 10", attractions: "Places for older kids", empty: "No entries yet.", extra: "Skate parks and pump tracks by canton" },
  },
};

// Kurze Hinweise für die Geburtstagskarten
export const BT: Record<Lang, { price: string; booking: string; source: string }> = {
  de: { price: "Preis", booking: "Reservation nötig", source: "Angaben laut offizieller Website" },
  fr: { price: "Prix", booking: "Réservation nécessaire", source: "Selon le site officiel" },
  it: { price: "Prezzo", booking: "Prenotazione necessaria", source: "Secondo il sito ufficiale" },
  en: { price: "Price", booking: "Booking required", source: "According to the official website" },
};

// Eigene Ferienangebote – immer als «von uns» gekennzeichnet (Interessenkonflikt offen sagen)
export const OWN_CAMPS: Record<Lang, { name: string; url: string; text: string }[]> = {
  de: [
    { name: "Jugendsprachferien", url: "https://jugendsprachferien.ch", text: "Sprachferien für Jugendliche in der Schweiz – ein Angebot von frilingue, den Betreibern von FamilyMap." },
    { name: "Family Hostel", url: "https://family-hostel.ch", text: "Familienwochen und Daycamps in den Bergen – ein Angebot von frilingue, den Betreibern von FamilyMap." },
  ],
  fr: [
    { name: "Jugendsprachferien", url: "https://jugendsprachferien.ch", text: "Séjours linguistiques pour ados en Suisse – une offre de frilingue, qui exploite FamilyMap." },
    { name: "Family Hostel", url: "https://family-hostel.ch", text: "Semaines en famille et camps de jour à la montagne – une offre de frilingue, qui exploite FamilyMap." },
  ],
  it: [
    { name: "Jugendsprachferien", url: "https://jugendsprachferien.ch", text: "Vacanze studio per ragazzi in Svizzera – un'offerta di frilingue, che gestisce FamilyMap." },
    { name: "Family Hostel", url: "https://family-hostel.ch", text: "Settimane per famiglie e campi diurni in montagna – un'offerta di frilingue, che gestisce FamilyMap." },
  ],
  en: [
    { name: "Jugendsprachferien", url: "https://jugendsprachferien.ch", text: "Language holidays for teenagers in Switzerland – run by frilingue, the team behind FamilyMap." },
    { name: "Family Hostel", url: "https://family-hostel.ch", text: "Family weeks and day camps in the mountains – run by frilingue, the team behind FamilyMap." },
  ],
};
