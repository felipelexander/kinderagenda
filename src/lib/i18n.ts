import type { Lang, Place, Category, EventItem } from "./types";

// Sprache kommt immer aus der URL: Deutsch ohne Präfix, Französisch unter /fr.
export const prefix = (lang: Lang) => (lang === "de" ? "" : `/${lang}`);

export const homePath = (lang: Lang) => prefix(lang) || "/";
export const placePath = (lang: Lang, p: Place) => `${prefix(lang)}/${lang === "de" ? p.slug_de : p.slug_fr}`;
export const eventPath = (lang: Lang, e: EventItem) => `${prefix(lang)}/event/${e.slug}`;

export const placeName = (lang: Lang, p: Place) => (lang === "de" ? p.name_de : p.name_fr);
export const categoryName = (lang: Lang, c: Category) => (lang === "de" ? c.name_de : c.name_fr);

// Eine Event-Seite gibt es in einer Sprache nur, wenn es dort einen Text gibt.
export const hasLang = (e: EventItem, lang: Lang) =>
  e.lang === lang || (lang === "de" ? !!e.summary_de : !!e.summary_fr);
export const summary = (e: EventItem, lang: Lang) => (lang === "de" ? e.summary_de : e.summary_fr);

const TZ = "Europe/Zurich";
const locale = (lang: Lang) => (lang === "de" ? "de-CH" : "fr-CH");

export function formatDate(lang: Lang, iso: string, withTime: boolean) {
  return new Intl.DateTimeFormat(locale(lang), {
    timeZone: TZ,
    weekday: "short",
    day: "numeric",
    month: "long",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(iso));
}

export function formatAge(lang: Lang, min: number | null, max: number | null) {
  const y = lang === "de" ? "Jahre" : "ans";
  if (min != null && max != null) return `${min}–${max} ${y}`;
  if (min != null) return lang === "de" ? `ab ${min} ${y}` : `dès ${min} ${y}`;
  if (max != null) return lang === "de" ? `bis ${max} ${y}` : `jusqu'à ${max} ${y}`;
  return null; // unbekannt → nichts anzeigen
}

export function formatPrice(lang: Lang, chf: number | null, note: string | null) {
  if (chf === 0) return lang === "de" ? "Gratis" : "Gratuit";
  if (chf != null) return `CHF ${chf.toFixed(2).replace(/\.00$/, ".–")}`;
  return note; // unbekannt → nur ein Hinweis, falls vorhanden
}

export const t = {
  de: {
    siteName: "Kinderagenda",
    homeTitle: "Kinderagenda – Ausflüge und Angebote für Kinder im Kanton Freiburg",
    homeDesc: "Kurse, Workshops, Museen, Theater und Märkte für Kinder und Familien im Kanton Freiburg, laufend aktualisiert.",
    upcoming: "Nächste Angebote",
    places: "Orte",
    none: "Zurzeit sind keine Angebote eingetragen.",
    placeTitle: (n: string) => `Kinder-Aktivitäten in ${n} – Kinderagenda`,
    placeDesc: (n: string) => `Angebote für Kinder und Familien in ${n}: Workshops, Museen, Sport, Theater und mehr.`,
    placeH1: (n: string) => `Mit Kindern in ${n}`,
    when: "Wann", where: "Wo", age: "Alter", price: "Preis",
    register: "Zur Anmeldung", source: "Quelle", allIn: "Alle Angebote in",
    demo: "Vorschau mit erfundenen Beispieldaten – nicht öffentlich.",
    otherLang: "Français",
  },
  fr: {
    siteName: "Kinderagenda",
    homeTitle: "Kinderagenda – sorties et activités pour enfants dans le canton de Fribourg",
    homeDesc: "Cours, ateliers, musées, théâtre et marchés pour enfants et familles dans le canton de Fribourg, mis à jour en continu.",
    upcoming: "Prochaines activités",
    places: "Lieux",
    none: "Aucune activité n'est inscrite pour le moment.",
    placeTitle: (n: string) => `Activités pour enfants à ${n} – Kinderagenda`,
    placeDesc: (n: string) => `Activités pour enfants et familles à ${n} : ateliers, musées, sport, théâtre et plus.`,
    placeH1: (n: string) => `Avec des enfants à ${n}`,
    when: "Quand", where: "Où", age: "Âge", price: "Prix",
    register: "S'inscrire", source: "Source", allIn: "Toutes les activités à",
    demo: "Aperçu avec des données d'exemple inventées – non public.",
    otherLang: "Deutsch",
  },
} as const;
