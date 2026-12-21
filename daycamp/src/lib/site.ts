// daycamp.ch – Marke, Betreiber und Texte an einer Stelle.
// German uses the root URL. Other languages use a prefix.
import type { Lang } from "../../../src/lib/types";

export type DcLang = Extract<Lang, "de" | "fr" | "en" | "it">;
export const DC_LANGS: DcLang[] = ["de", "fr", "en", "it"];

export const SITE = {
  name: "daycamp.ch",
  domain: "daycamp.ch",
  // Cloudflare Web Analytics (ohne Cookies): Token nach dem Aufschalten eintragen.
  cfAnalyticsToken: null as string | null,
  submitUrl: "https://familymap.ch/eintragen", // Formular von FamilyMap, gleiche Datenbank
};

// Offen sagen, wer dahintersteht: Eigene Angebote werden gelistet wie alle anderen und sichtbar markiert.
export const OPERATOR = {
  name: "frilingue GmbH",
  address: "Stöckackerstrasse 93, 3018 Bern",
  email: "info@frilingue.ch",
  responsible: "Philipp Weber",
};

export const PATHS = {
  en: { calendar:"/en/school-holidays", quiz:"/en/quiz", soon:"/en/last-minute", home:"/en", blog:"/en/blog", advisor:"/en/advisor", saved:"/en/favourites", about:"/en/about", legal:"/en/legal" },
  it: { calendar:"/it/vacanze-scolastiche", quiz:"/it/quiz", soon:"/it/last-minute", home:"/it", blog:"/it/blog", advisor:"/it/consulente", saved:"/it/preferiti", about:"/it/chi-siamo", legal:"/it/note-legali" },
  de: { calendar:"/ferienkalender", quiz:"/camp-quiz", soon:"/last-minute", home: "/", blog:"/blog", advisor:"/campberater", saved:"/merkliste", about: "/ueber-uns", legal: "/impressum" },
  fr: { calendar:"/fr/vacances-scolaires", quiz:"/fr/quiz", soon:"/fr/last-minute", home: "/fr", blog:"/fr/blog", advisor:"/fr/conseiller", saved:"/fr/favoris", about: "/fr/a-propos", legal: "/fr/mentions-legales" },
} as const;

export const T = {
  en:{
    title:"Day camps in Switzerland during school holidays",description:"Compare Swiss day camps by age, activity, dates and price. Find local holiday care and register with the organiser.",
    h1:"Day camps in Switzerland",lead:"Supervised holiday activities without overnight stays.",
    cantonTitle:(c:string)=>`Day camps in the canton of ${c}`,cantonDesc:(c:string)=>`Compare holiday activities in ${c} by date, age and price. Register directly with the provider.`,
    byCanton:"By canton",upcoming:"Upcoming day camps",none:"No camps listed yet.",submit:"List a camp for free",register:"Register",source:"Provider information",own:"Run by the site operator",halfDay:"Half day",lunchYes:"Lunch included",lunchNo:"Bring lunch",about:"About us",legal:"Legal notice and privacy",demo:"Preview with fictional examples",allSwitzerland:"All Switzerland"
  },
  it:{
    title:"Campi diurni in Svizzera durante le vacanze scolastiche",description:"Confronta campi diurni in Svizzera per età, attività, date e prezzo. Iscriviti direttamente presso gli organizzatori.",
    h1:"Campi diurni in Svizzera",lead:"Attività durante le vacanze con assistenza e senza pernottamento.",
    cantonTitle:(c:string)=>`Campi diurni nel Cantone ${c}`,cantonDesc:(c:string)=>`Confronta le attività per le vacanze nel Cantone ${c} per data, età e prezzo. Iscriviti presso gli organizzatori.`,
    byCanton:"Per cantone",upcoming:"Prossimi campi diurni",none:"Non ci sono ancora campi.",submit:"Segnala un campo gratis",register:"Iscriviti",source:"Informazioni dell’organizzatore",own:"Offerta del gestore",halfDay:"Mezza giornata",lunchYes:"Pranzo incluso",lunchNo:"Portare il pranzo",about:"Chi siamo",legal:"Note legali e privacy",demo:"Anteprima con esempi fittizi",allSwitzerland:"Tutta la Svizzera"
  },
  de: {
    title: "Daycamps in der Schweiz: alle Angebote in den Schulferien",
    description: "Daycamps und Ferienbetreuung ohne Übernachtung in der ganzen Schweiz vergleichen: Sport, Technik, Kreativ, Natur. Mit Alter, Preis, Zeiten und Link zur Anmeldung.",
    h1: "Daycamps in der Schweiz",
    lead: "Betreute Ferienwochen ohne Übernachtung: morgens bringen, abends abholen. Alle Angebote mit Alter, Preis und Link zum Anbieter.",
    cantonTitle: (c: string) => `Daycamps im Kanton ${c}`,
    cantonDesc: (c: string) => `Daycamps und Ferienbetreuung ohne Übernachtung im Kanton ${c}: Termine, Alter, Preise und Anmeldung.`,
    byCanton: "Nach Kanton",
    upcoming: "Nächste Daycamps",
    none: "Hier gibt es noch keine Daycamps. Kennen Sie eines? Tragen Sie es gratis ein.",
    submit: "Camp gratis eintragen",
    register: "Zur Anmeldung",
    source: "Angaben des Anbieters",
    own: "Angebot des Betreibers",
    halfDay: "auch halbtags",
    lunchYes: "mit Mittagessen",
    lunchNo: "Lunch mitbringen",
    about: "Über uns",
    legal: "Impressum & Datenschutz",
    demo: "Vorschau mit erfundenen Beispielen – nicht echt.",
    allSwitzerland: "Ganze Schweiz",
  },
  fr: {
    title: "Camps de jour en Suisse : tous les day camps pendant les vacances",
    description: "Comparer les camps de jour et l'accueil vacances sans nuitée dans toute la Suisse : sport, technique, créatif, nature. Avec âge, prix, horaires et lien d'inscription.",
    h1: "Camps de jour en Suisse",
    lead: "Des semaines de vacances encadrées sans nuitée : on dépose le matin, on récupère le soir. Toutes les offres avec âge, prix et lien vers l'organisateur.",
    cantonTitle: (c: string) => `Camps de jour – canton ${c}`,
    cantonDesc: (c: string) => `Camps de jour et accueil vacances sans nuitée, canton ${c} : dates, âges, prix et inscription.`,
    byCanton: "Par canton",
    upcoming: "Prochains camps de jour",
    none: "Pas encore de camp de jour ici. Vous en connaissez un ? Inscrivez-le gratuitement.",
    submit: "Inscrire un camp gratuitement",
    register: "Inscription",
    source: "Indications de l'organisateur",
    own: "Offre de l'exploitant",
    halfDay: "aussi à la demi-journée",
    lunchYes: "repas de midi compris",
    lunchNo: "pique-nique à apporter",
    about: "À propos",
    legal: "Mentions légales",
    demo: "Aperçu avec des exemples inventés – pas réel.",
    allSwitzerland: "Toute la Suisse",
  },
} as const;
