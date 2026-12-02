// Karte: Pfade und Texte. Kacheln von swisstopo (frei nutzbar mit Quellenangabe «© swisstopo»).
import type { Lang } from "./types";
import { prefix } from "./i18n";

export const MAP_SEG: Record<Lang, string> = { de: "karte", fr: "carte", it: "mappa", en: "map" };
export const mapPath = (lang: Lang) => `${prefix(lang)}/${MAP_SEG[lang]}`;

export const MT = {
  de: {
    nav: "Karte", title: "Karte: Ausflüge mit Kindern in der Schweiz",
    lead: "Ausflugsziele, Kinderwanderungen und Termine der nächsten 30 Tage auf einen Blick.",
    desc: "Interaktive Karte mit Ausflugszielen, Kinderwanderungen und Kinder-Veranstaltungen in der ganzen Schweiz – mit Filter nach Alter und Regenwetter.",
    attractions: "Ausflugsziele", hikes: "Wanderungen", events: "Termine (30 Tage)",
    age: "Alter", anyAge: "Jedes Alter", years: "Jahre", rain: "Nur bei Regen geeignet",
    near: "In meiner Nähe", nearFail: "Standort nicht verfügbar.", nearNote: "Dein Standort bleibt in deinem Browser.",
    shown: (n: number) => `${n} Orte`, more: (n: number) => `+ ${n} weitere`, open: "Ansehen", noscript: "Die Karte braucht JavaScript. Alle Einträge findest du auch in den Listen.",
    lists: "Als Liste",
  },
  fr: {
    nav: "Carte", title: "Carte : sorties avec des enfants en Suisse",
    lead: "Excursions, randonnées pour enfants et activités des 30 prochains jours en un coup d'œil.",
    desc: "Carte interactive des excursions, randonnées et activités pour enfants dans toute la Suisse – filtres par âge et par temps de pluie.",
    attractions: "Excursions", hikes: "Randonnées", events: "Activités (30 jours)",
    age: "Âge", anyAge: "Tous âges", years: "ans", rain: "Seulement par temps de pluie",
    near: "Près de moi", nearFail: "Position non disponible.", nearNote: "Ta position reste dans ton navigateur.",
    shown: (n: number) => `${n} lieux`, more: (n: number) => `+ ${n} autres`, open: "Voir", noscript: "La carte nécessite JavaScript. Toutes les entrées figurent aussi dans les listes.",
    lists: "En liste",
  },
  it: {
    nav: "Mappa", title: "Mappa: gite con bambini in Svizzera",
    lead: "Mete, escursioni per bambini e attività dei prossimi 30 giorni a colpo d'occhio.",
    desc: "Mappa interattiva con gite, escursioni e attività per bambini in tutta la Svizzera – filtri per età e per giornate di pioggia.",
    attractions: "Gite", hikes: "Escursioni", events: "Attività (30 giorni)",
    age: "Età", anyAge: "Tutte le età", years: "anni", rain: "Solo con la pioggia",
    near: "Vicino a me", nearFail: "Posizione non disponibile.", nearNote: "La tua posizione resta nel tuo browser.",
    shown: (n: number) => `${n} luoghi`, more: (n: number) => `+ altri ${n}`, open: "Apri", noscript: "La mappa richiede JavaScript. Tutte le voci si trovano anche negli elenchi.",
    lists: "Come elenco",
  },
  en: {
    nav: "Map", title: "Map: days out with kids in Switzerland",
    lead: "Attractions, kids' hikes and events in the next 30 days at a glance.",
    desc: "Interactive map of family attractions, kids' hikes and children's events across Switzerland – filter by age and rainy-day options.",
    attractions: "Attractions", hikes: "Hikes", events: "Events (30 days)",
    age: "Age", anyAge: "Any age", years: "years", rain: "Rainy-day only",
    near: "Near me", nearFail: "Location not available.", nearNote: "Your location stays in your browser.",
    shown: (n: number) => `${n} places`, more: (n: number) => `+ ${n} more`, open: "Open", noscript: "The map needs JavaScript. All entries are also in the lists.",
    lists: "As a list",
  },
} as const;
