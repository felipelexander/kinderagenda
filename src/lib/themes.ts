// Themenseiten (SEO): Regenwetter, Weihnachten, Winter, Gratis, Kinderwagen, Kleinkinder. Inhalte werden aus Ausflugszielen, Wanderungen und Terminen
// gefiltert – keine eigenen Daten. Zu wenig Inhalt (< 3 Einträge) → noindex, Seite bleibt aber erreichbar.
import type { Lang, EventItem, Hike, Attraction } from "./types";
import { prefix } from "./i18n";
import { attractionsPath } from "./attractions";

export type ThemeKey = "rain" | "museum" | "christmas" | "winter" | "free" | "stroller" | "toddler";
export const THEMES: ThemeKey[] = ["rain", "museum", "christmas", "winter", "free", "stroller", "toddler"];

const SEG: Record<ThemeKey, Record<Lang, string>> = {
  rain: { de: "regenwetter", fr: "temps-de-pluie", it: "pioggia", en: "rainy-day" },
  museum: { de: "museen", fr: "musees", it: "musei", en: "museums" },
  christmas: { de: "weihnachten", fr: "noel", it: "natale", en: "christmas" },
  winter: { de: "winter", fr: "hiver", it: "inverno", en: "winter" },
  free: { de: "gratis", fr: "gratuit", it: "gratis", en: "free" },
  stroller: { de: "kinderwagen", fr: "poussette", it: "passeggino", en: "pushchair" },
  toddler: { de: "kleinkinder", fr: "tout-petits", it: "piccoli", en: "toddlers" },
};
export const SEGS = SEG;
// Regenwetter und Museen hängen unter den Ausflugszielen, die saisonalen Seiten liegen oben
export const UNDER_ATTRACTIONS: ThemeKey[] = ["rain", "museum"];
export const themePath = (lang: Lang, k: ThemeKey) => (UNDER_ATTRACTIONS.includes(k) ? `${attractionsPath(lang)}/${SEG[k][lang]}` : `${prefix(lang)}/${SEG[k][lang]}`);

const XMAS = /weihnacht|kerzenzieh|christkind|chlaus|coulage de bougies|bougies|candele|candle[- ]dipping|advent|samichlaus|nikolaus|christkind|krippe|grittib|lebkuchen|guetzli|noël|noel|saint-nicolas|st-nicolas|biscôme|natale|avvento|babbo|presepe|christmas|santa/i;
const WINTER = /schlitt|\bski|snowboard|schnee|eislauf|schlittschuh|eisbahn|iglu|luge|patin|neige|raquette|slitt|pattin|\bneve\b|ciaspol|snow|skating|sledg|\bwinter(?!thur)|hiver|inverno/i; // nicht: Winterthur, Genève
const SNOW = /schlitt|eisbahn|eislauf|schlittschuh|patinoire|pattinaggio|ice rink|luge|slitt|sledg|snowtubing|snow tubing|skilift|t[ée]l[ée]ski|jardin des neiges|snowpark|funslope|eishalle|eisfeld/i;
const SNOW_TEXT = /eisbahn|schlittschuh|patinoire|pista di pattinaggio|ice rink|snowtubing|snow tubing|skilift|t[ée]l[ée]ski|übungslift|skifahren|skischule|école de ski|scuola di sci|ski school|schlittelweg|schlittelbahn|eishalle|eisfeld|eislauf|patinage/i; // nicht «piste de luge»: Sommerrodelbahnen
// Museen für Kinder (27.12.2026, Sistrix: «museen für kinder» Platz 20): Museen und Science Center
const MUSEUM = new Set(["museum", "science"]);
// von Natur aus drinnen; ausdrücklich "eher bei schönem Wetter" (rain_ok = false) bleibt draussen
const INDOOR = new Set(["museum", "science", "indoor"]);
// Gratis: Preis 0 oder ausdrücklich "gratis/Eintritt frei" in der Preisangabe (nicht "frei" allein: freiwillig, Freitag …)
const FREE = /gratis|kostenlos|eintritt frei|entr[ée]e (libre|gratuite)|gratuit|ingresso (libero|gratuito)|\bfree\b/i;
const isFree = (e: EventItem) => e.price_chf === 0 || (e.price_chf == null && FREE.test(e.price_note ?? ""));
// Kleinkinder: ausdrücklich ab höchstens 3 Jahren (fehlende Angabe zählt nicht)
const small = (a: number | null) => a != null && a <= 3;
const evText = (e: EventItem, lang: Lang) => `${e.title} ${e[`summary_${lang}`] ?? ""}`;

export function themeItems(k: ThemeKey, lang: Lang, d: { events: EventItem[]; hikes: Hike[]; attractions: Attraction[] }) {
  if (k === "rain") return { events: [], hikes: [], attractions: d.attractions.filter((a) => a.rain_ok === true || (a.rain_ok == null && INDOOR.has(a.kind))) };
  if (k === "museum") return { events: [], hikes: [], attractions: d.attractions.filter((a) => MUSEUM.has(a.kind)) };
  if (k === "free") return { events: d.events.filter(isFree), hikes: [], attractions: [] };
  if (k === "stroller") return { events: [], hikes: d.hikes.filter((h) => h.stroller_ok === true), attractions: d.attractions.filter((a) => a.stroller_ok === true) };
  if (k === "toddler") return { events: d.events.filter((e) => small(e.age_min)), hikes: d.hikes.filter((h) => small(h.min_age)), attractions: d.attractions.filter((a) => small(a.age_min)) };
  if (k === "christmas") return { events: d.events.filter((e) => XMAS.test(evText(e, lang))), hikes: [], attractions: [] };
  // Schnee und Eis zuerst (Eisbahnen, Snowtubing, Skilifte, Schlittelangebote), danach warme Ziele.
  // Nur eindeutige Schnee-/Eis-Wörter: «Winter» allein trifft auch «im Winter geschlossen».
  const snow = d.attractions.filter((a) => SNOW.test(a.name) || SNOW_TEXT.test(a[`summary_${lang}`] ?? ""));
  return {
    events: d.events.filter((e) => WINTER.test(evText(e, lang)) && !XMAS.test(evText(e, lang))),
    hikes: d.hikes.filter((h) => WINTER.test(`${h.name} ${h.season ?? ""}`)),
    snow,
    attractions: d.attractions.filter((a) => !snow.includes(a) && (a.kind === "bath" || a.kind === "indoor" || (a.rain_ok && a.kind === "science"))),
  };
}

type Txt = { nav: string; title: string; h1: string; desc: string; intro: string[]; events: string; hikes: string; attractions: string; empty: string; snow?: string };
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
  museum: {
    de: { nav: "Museen", title: "Museen für Kinder in der Schweiz", h1: "Museen für Kinder in der Schweiz",
      desc: "Kindermuseen, Science Center und Museen zum Anfassen in der ganzen Schweiz – nach Kanton, mit Alter und Anreise. Ideal für Regentage.",
      intro: ["Ein gutes Museum für Kinder lädt zum Anfassen, Ausprobieren und Mitmachen ein: Dinosaurier aus der Nähe sehen, Experimente selbst auslösen, in alte Zeiten eintauchen oder Spielzeug von früher entdecken. Hier stehen Kindermuseen, Science Center und Museen mit Angeboten für Familien aus der ganzen Schweiz, nach Kanton geordnet.",
        "Jede Seite nennt, ab welchem Alter sich der Besuch lohnt, ob er sich für Regentage eignet, ob der Kinderwagen mitkommt und wie man mit Bahn und Bus hinkommt. So findest du schnell ein Museum, das zum Alter deiner Kinder passt.",
        "Alle Angaben stammen von den offiziellen Websites der Museen. Öffnungszeiten, Preise und Sonderausstellungen ändern sich – bitte vor dem Besuch dort nachsehen."],
      events: "", hikes: "", attractions: "Museen nach Kanton", empty: "Noch keine Einträge." },
    fr: { nav: "Musées", title: "Musées pour enfants en Suisse", h1: "Musées pour enfants en Suisse",
      desc: "Musées pour enfants, centres scientifiques et musées interactifs dans toute la Suisse – par canton, avec âge et accès. Idéal par temps de pluie.",
      intro: ["Un bon musée pour enfants invite à toucher, essayer et participer: voir des dinosaures de près, lancer soi-même des expériences, plonger dans le passé ou découvrir les jouets d'autrefois. Voici des musées pour enfants, des centres scientifiques et des musées avec des offres pour les familles dans toute la Suisse, classés par canton.",
        "Chaque page indique à partir de quel âge la visite vaut la peine, si elle convient par temps de pluie, si la poussette passe et comment s'y rendre en train et en bus. Tu trouves ainsi vite un musée adapté à l'âge de tes enfants.",
        "Toutes les informations proviennent des sites officiels des musées. Horaires, prix et expositions temporaires changent – vérifie-les avant ta visite."],
      events: "", hikes: "", attractions: "Musées par canton", empty: "Pas encore d'entrées." },
    it: { nav: "Musei", title: "Musei per bambini in Svizzera", h1: "Musei per bambini in Svizzera",
      desc: "Musei per bambini, science center e musei interattivi in tutta la Svizzera – per cantone, con età e come arrivare. Ideali nei giorni di pioggia.",
      intro: ["Un buon museo per bambini invita a toccare, provare e partecipare: vedere i dinosauri da vicino, fare esperimenti, tuffarsi nel passato o scoprire i giocattoli di una volta. Qui trovi musei per bambini, science center e musei con offerte per le famiglie in tutta la Svizzera, ordinati per cantone.",
        "Ogni pagina indica da che età vale la pena la visita, se è adatta ai giorni di pioggia, se si passa con il passeggino e come arrivare in treno e in bus. Così trovi in fretta un museo adatto all'età dei tuoi figli.",
        "Tutte le informazioni vengono dai siti ufficiali dei musei. Orari, prezzi e mostre temporanee cambiano – controllali prima della visita."],
      events: "", hikes: "", attractions: "Musei per cantone", empty: "Ancora nessuna voce." },
    en: { nav: "Museums", title: "Museums for kids in Switzerland", h1: "Museums for kids in Switzerland",
      desc: "Children's museums, science centres and hands-on museums across Switzerland – by canton, with ages and how to get there. Perfect for rainy days.",
      intro: ["A good museum for children invites them to touch, try and join in: seeing dinosaurs up close, setting off experiments, travelling back in time or discovering toys from the past. Here are children's museums, science centres and family-friendly museums from all over Switzerland, sorted by canton.",
        "Each page says from what age a visit is worthwhile, whether it suits a rainy day, whether you can bring a pushchair and how to get there by train and bus. That way you quickly find a museum that fits your children's ages.",
        "All details come from the museums' official websites. Opening hours, prices and temporary exhibitions change – please check there before you go."],
      events: "", hikes: "", attractions: "Museums by canton", empty: "No entries yet." },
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
    de: { nav: "Winter", title: "Ausflüge im Winter mit Kindern: Schlitteln, Eisbahn & Indoor", h1: "Ausflüge im Winter mit Kindern",
      desc: "Winterausflüge mit Kindern in der Schweiz: Schlittelwege, Eisbahnen, Schneeschuh- und Winterwanderungen, dazu Hallenbäder und Indoor-Ziele für kalte Tage.",
      intro: ["Schnee, Eis und kurze Tage: Hier findest du Schlittelwege, Eisbahnen, Schneeschuh- und Winterwanderungen und Winter-Termine für Kinder – und für ganz kalte Tage Hallenbäder, Indoor-Spielwelten und Science Center.", "Bei Schnee- und Eisangeboten vorher die aktuellen Verhältnisse auf der offiziellen Seite prüfen."],
      events: "Winter-Termine", hikes: "Schlittelwege & Winterwanderungen", attractions: "Warm bleiben: Bäder & Indoor", empty: "Noch keine Wintereinträge.", snow: "Schnee & Eis: Eisbahnen, Pisten, Snowtubing" },
    fr: { nav: "Hiver", title: "Activités en famille en hiver : luge, patinoire et sorties", h1: "Activités en famille en hiver",
      desc: "Que faire en hiver avec des enfants en Suisse ? Pistes de luge, patinoires, raquettes et randonnées d'hiver, piscines et jeux couverts pour les jours froids.",
      intro: ["Neige, glace et journées courtes : voici des activités d'hiver pour enfants, des randonnées hivernales et des excursions agréables même par le froid – piscines, espaces de jeux couverts et centres scientifiques.", "Pour la neige et la glace, vérifie les conditions actuelles sur le site officiel."],
      events: "Activités d'hiver", hikes: "Luge, raquettes et randonnées d'hiver", attractions: "Au chaud : piscines et jeux couverts", empty: "Pas encore d'entrées d'hiver.", snow: "Neige et glace : patinoires, pistes, snowtubing" },
    it: { nav: "Inverno", title: "Inverno con i bambini: slitta, ghiaccio e gite", h1: "Gite invernali con i bambini",
      desc: "Slitta, pattinaggio, escursioni invernali e mete al caldo per famiglie in Svizzera.",
      intro: ["Neve, ghiaccio e giornate corte: ecco attività invernali per bambini, escursioni invernali e mete piacevoli anche col freddo – piscine, giochi al coperto e centri scientifici.", "Per neve e ghiaccio, controlla le condizioni attuali sul sito ufficiale."],
      events: "Attività invernali", hikes: "Slitta, ciaspole ed escursioni invernali", attractions: "Al caldo: piscine e giochi al coperto", empty: "Ancora nessuna voce invernale.", snow: "Neve e ghiaccio: piste di pattinaggio, skilift, snowtubing" },
    en: { nav: "Winter", title: "Winter with kids: sledging, ice & days out", h1: "Winter days out with kids",
      desc: "Sledging, ice skating, winter walks and warm days out for families in Switzerland.",
      intro: ["Snow, ice and short days: here are winter events for kids, winter walks and places that are fun even in the cold – pools, indoor play and science centres.", "For snow and ice activities, check current conditions on the official website first."],
      events: "Winter events", hikes: "Sledging runs & winter walks", attractions: "Stay warm: pools & indoor play", empty: "No winter entries yet.", snow: "Snow & ice: rinks, slopes, snow tubing" },
  },
  free: {
    de: { nav: "Gratis", title: "Gratis-Ausflüge und Angebote für Kinder", h1: "Gratis mit Kindern: kostenlose Angebote",
      desc: "Kostenlose Kinderangebote in der Schweiz: Workshops, Führungen, Lesungen und Familientage ohne Eintritt – nach Datum.",
      intro: ["Ein guter Familientag muss nichts kosten. Hier stehen Termine für Kinder, bei denen der Veranstalter keinen Eintritt verlangt.", "Die Angaben stammen von den Veranstaltern. Manchmal ist eine Anmeldung nötig – bitte dort prüfen."],
      events: "Kostenlose Termine", hikes: "", attractions: "", empty: "Im Moment stehen keine kostenlosen Termine an." },
    fr: { nav: "Gratuit", title: "Sorties et activités gratuites pour enfants", h1: "Gratuit avec des enfants : activités sans frais",
      desc: "Activités gratuites pour enfants en Suisse : ateliers, visites, lectures et journées familles sans entrée – par date.",
      intro: ["Une belle journée en famille n'a pas besoin de coûter cher. Voici les activités pour enfants pour lesquelles l'organisateur ne demande pas d'entrée.", "Les informations viennent des organisateurs. Une inscription est parfois nécessaire – vérifie sur leur site."],
      events: "Activités gratuites", hikes: "", attractions: "", empty: "Aucune activité gratuite pour le moment." },
    it: { nav: "Gratis", title: "Gite e attività gratuite per bambini", h1: "Gratis con i bambini: attività senza costi",
      desc: "Attività gratuite per bambini in Svizzera: laboratori, visite, letture e giornate per famiglie senza biglietto – per data.",
      intro: ["Una bella giornata in famiglia non deve costare. Ecco le attività per bambini per cui l'organizzatore non chiede biglietto.", "Le informazioni provengono dagli organizzatori. A volte serve l'iscrizione – controlla sul loro sito."],
      events: "Attività gratuite", hikes: "", attractions: "", empty: "Al momento nessuna attività gratuita." },
    en: { nav: "Free", title: "Free things to do with kids in Switzerland", h1: "Free days out with kids",
      desc: "Free activities for children in Switzerland: workshops, tours, story times and family days with no entry fee – by date.",
      intro: ["A good family day doesn't have to cost anything. These are children's events where the organiser charges no entry.", "Details come from the organisers. Sometimes you need to register – please check with them."],
      events: "Free events", hikes: "", attractions: "", empty: "No free events right now." },
  },
  stroller: {
    de: { nav: "Mit Kinderwagen", title: "Ausflüge mit Kinderwagen: Wanderungen & Ziele", h1: "Ausflüge und Wanderungen mit Kinderwagen",
      desc: "Kinderwagentaugliche Wanderungen und Ausflugsziele in der Schweiz – mit Länge, Gehzeit und Ausgangspunkt.",
      intro: ["Mit Baby oder Kleinkind zählt jeder Weg: Hier stehen Wanderungen und Ausflugsziele, die laut offizieller Quelle mit dem Kinderwagen machbar sind.", "Bei Schnee, Nässe oder Baustellen kann sich das ändern. Bitte vorher die aktuellen Verhältnisse prüfen."],
      events: "", hikes: "Kinderwagen-Wanderungen", attractions: "Ausflugsziele mit Kinderwagen", empty: "Noch keine Einträge." },
    fr: { nav: "Avec poussette", title: "Sorties avec poussette : balades et excursions", h1: "Balades et sorties avec poussette",
      desc: "Randonnées et excursions accessibles en poussette en Suisse – avec longueur, durée et point de départ.",
      intro: ["Avec un bébé ou un tout-petit, chaque chemin compte : voici des balades et excursions praticables en poussette selon la source officielle.", "Neige, pluie ou travaux peuvent changer la donne. Vérifie les conditions avant de partir."],
      events: "", hikes: "Balades avec poussette", attractions: "Excursions avec poussette", empty: "Pas encore d'entrées." },
    it: { nav: "Con passeggino", title: "Gite con passeggino: passeggiate e mete", h1: "Passeggiate e gite con il passeggino",
      desc: "Escursioni e mete adatte al passeggino in Svizzera – con lunghezza, durata e punto di partenza.",
      intro: ["Con un neonato o un bimbo piccolo ogni sentiero conta: ecco escursioni e mete percorribili col passeggino secondo la fonte ufficiale.", "Neve, pioggia o cantieri possono cambiare le cose. Controlla le condizioni prima di partire."],
      events: "", hikes: "Passeggiate col passeggino", attractions: "Mete col passeggino", empty: "Ancora nessuna voce." },
    en: { nav: "Pushchair-friendly", title: "Pushchair-friendly walks and days out", h1: "Walks and days out with a pushchair",
      desc: "Pushchair-friendly walks and places to visit in Switzerland – with distance, walking time and starting point.",
      intro: ["With a baby or toddler, every path matters: these walks and places are pushchair-friendly according to the official source.", "Snow, rain or roadworks can change that. Please check current conditions before you go."],
      events: "", hikes: "Pushchair-friendly walks", attractions: "Pushchair-friendly places", empty: "No entries yet." },
  },
  toddler: {
    de: { nav: "Kleinkinder", title: "Ausflüge mit Kleinkindern (0–3 Jahre)", h1: "Mit Kleinkindern unterwegs",
      desc: "Angebote, Ausflugsziele und Wanderungen für Kleinkinder ab 0 bis 3 Jahren in der Schweiz.",
      intro: ["Hier steht nur, was laut Veranstalter oder offizieller Quelle schon für die Kleinsten geeignet ist – ab spätestens 3 Jahren.", "Altersangaben sind Richtwerte der Anbieter. Du kennst dein Kind am besten."],
      events: "Termine für die Kleinsten", hikes: "Wanderungen für Kleinkinder", attractions: "Ausflugsziele für Kleinkinder", empty: "Noch keine Einträge." },
    fr: { nav: "Tout-petits", title: "Sorties avec des tout-petits (0–3 ans)", h1: "Sorties avec des tout-petits",
      desc: "Activités, excursions et balades pour les tout-petits de 0 à 3 ans en Suisse.",
      intro: ["Ici ne figure que ce que l'organisateur ou la source officielle indique comme adapté aux plus petits – dès 3 ans au plus tard.", "Les âges sont indicatifs. Tu connais ton enfant mieux que personne."],
      events: "Activités pour les tout-petits", hikes: "Balades pour tout-petits", attractions: "Excursions pour tout-petits", empty: "Pas encore d'entrées." },
    it: { nav: "Piccolissimi", title: "Gite con bambini piccoli (0–3 anni)", h1: "In giro con i più piccoli",
      desc: "Attività, mete ed escursioni per bambini da 0 a 3 anni in Svizzera.",
      intro: ["Qui c'è solo ciò che l'organizzatore o la fonte ufficiale indica come adatto ai più piccoli – al più tardi dai 3 anni.", "Le età sono indicative. Nessuno conosce tuo figlio meglio di te."],
      events: "Attività per i più piccoli", hikes: "Escursioni per bambini piccoli", attractions: "Mete per bambini piccoli", empty: "Ancora nessuna voce." },
    en: { nav: "Toddlers", title: "Days out with toddlers (0–3 years)", h1: "Out and about with toddlers",
      desc: "Activities, places and walks for toddlers aged 0 to 3 in Switzerland.",
      intro: ["Only what the organiser or official source says suits the youngest – from age 3 at the latest.", "Ages are the providers' guidance. You know your child best."],
      events: "Events for the youngest", hikes: "Walks for toddlers", attractions: "Places for toddlers", empty: "No entries yet." },
  },
};
