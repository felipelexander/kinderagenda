import type { Lang, Place, Category, EventItem } from "./types";

// Sprache kommt immer aus der URL: Deutsch ohne Präfix, Französisch unter /fr.
export const prefix = (lang: Lang) => (lang === "de" ? "" : `/${lang}`);

export const homePath = (lang: Lang) => prefix(lang) || "/";
export const placePath = (lang: Lang, p: Place) => `${prefix(lang)}/${p[`slug_${lang}`]}`;
export const eventPath = (lang: Lang, e: EventItem) => `${prefix(lang)}/event/${e.slug}`;

export const placeName = (lang: Lang, p: Place) => p[`name_${lang}`];
export const categoryName = (lang: Lang, c: Category) => c[`name_${lang}`];

// Eine Event-Seite gibt es in einer Sprache nur, wenn es dort einen Text gibt.
export const summary = (e: EventItem, lang: Lang) => e[`summary_${lang}`];
export const hasLang = (e: EventItem, lang: Lang) => !!summary(e, lang);

const TZ = "Europe/Zurich";
export const locale = (lang: Lang) => `${lang}-CH`;

export function formatDate(lang: Lang, iso: string, withTime: boolean) {
  return new Intl.DateTimeFormat(locale(lang), {
    timeZone: TZ,
    weekday: "short",
    day: "numeric",
    month: "long",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(iso));
}

const dayKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(iso));
const timeOf = (lang: Lang, iso: string) =>
  new Intl.DateTimeFormat(locale(lang), { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

// Gleicher Tag: „Mi., 31. März, 13:30–15:00“; sonst von–bis mit Datum.
export function formatRange(lang: Lang, start: string, end: string | null, allDay: boolean) {
  if (!end) return formatDate(lang, start, !allDay);
  if (dayKey(start) === dayKey(end))
    return allDay ? formatDate(lang, start, false) : `${formatDate(lang, start, false)}, ${timeOf(lang, start)}–${timeOf(lang, end)}`;
  return `${formatDate(lang, start, !allDay)} – ${formatDate(lang, end, !allDay)}`;
}

export function formatAge(lang: Lang, min: number | null, max: number | null) {
  const T = t[lang];
  if (min != null && max != null) return `${min}–${max} ${T.years}`;
  if (min != null) return T.ageFrom(min);
  if (max != null) return T.ageTo(max);
  return null; // unbekannt → nichts anzeigen
}

export function formatPrice(lang: Lang, chf: number | null, note: string | null) {
  if (chf === 0) return t[lang].free;
  if (chf != null) return `CHF ${chf.toFixed(2).replace(/\.00$/, ".–")}`;
  return note; // unbekannt → nur ein Hinweis, falls vorhanden
}

export const LANG_LABEL: Record<Lang, string> = { de: "Deutsch", fr: "Français", it: "Italiano", en: "English" };

export const t = {
  de: {
    siteName: "Kinderagenda",
    tagline: "Ausflüge und Angebote für Kinder in der ganzen Schweiz",
    homeDesc: "Kurse, Workshops, Museen, Theater und Märkte für Kinder und Familien in der ganzen Schweiz, laufend aktualisiert.",
    upcoming: "Nächste Angebote", places: "Orte", none: "Zurzeit sind keine Angebote eingetragen.",
    placeTitle: (n: string) => `Kinder-Aktivitäten in ${n} – Kinderagenda`,
    placeDesc: (n: string) => `Angebote für Kinder und Familien in ${n}: Workshops, Museen, Sport, Theater und mehr.`,
    placeH1: (n: string) => `Mit Kindern in ${n}`,
    when: "Wann", where: "Wo", age: "Alter", price: "Preis",
    register: "Zur Anmeldung", source: "Quelle", allIn: "Alle Angebote in",
    years: "Jahre", ageFrom: (n: number) => `ab ${n} Jahren`, ageTo: (n: number) => `bis ${n} Jahre`, free: "Gratis",
    demo: "Vorschau mit erfundenen Beispieldaten – nicht öffentlich.",
  },
  fr: {
    siteName: "Kinderagenda",
    tagline: "Sorties et activités pour enfants dans toute la Suisse",
    homeDesc: "Cours, ateliers, musées, théâtre et marchés pour enfants et familles dans toute la Suisse, mis à jour en continu.",
    upcoming: "Prochaines activités", places: "Lieux", none: "Aucune activité n'est inscrite pour le moment.",
    placeTitle: (n: string) => `Activités pour enfants à ${n} – Kinderagenda`,
    placeDesc: (n: string) => `Activités pour enfants et familles à ${n} : ateliers, musées, sport, théâtre et plus.`,
    placeH1: (n: string) => `Avec des enfants à ${n}`,
    when: "Quand", where: "Où", age: "Âge", price: "Prix",
    register: "S'inscrire", source: "Source", allIn: "Toutes les activités à",
    years: "ans", ageFrom: (n: number) => `dès ${n} ans`, ageTo: (n: number) => `jusqu'à ${n} ans`, free: "Gratuit",
    demo: "Aperçu avec des données d'exemple inventées – non public.",
  },
  it: {
    siteName: "Kinderagenda",
    tagline: "Gite e attività per bambini in tutta la Svizzera",
    homeDesc: "Corsi, laboratori, musei, teatro e mercati per bambini e famiglie in tutta la Svizzera, aggiornati di continuo.",
    upcoming: "Prossime attività", places: "Luoghi", none: "Al momento non ci sono attività.",
    placeTitle: (n: string) => `Attività per bambini a ${n} – Kinderagenda`,
    placeDesc: (n: string) => `Attività per bambini e famiglie a ${n}: laboratori, musei, sport, teatro e altro.`,
    placeH1: (n: string) => `Con i bambini a ${n}`,
    when: "Quando", where: "Dove", age: "Età", price: "Prezzo",
    register: "Iscrizione", source: "Fonte", allIn: "Tutte le attività a",
    years: "anni", ageFrom: (n: number) => `da ${n} anni`, ageTo: (n: number) => `fino a ${n} anni`, free: "Gratuito",
    demo: "Anteprima con dati di esempio inventati – non pubblica.",
  },
  en: {
    siteName: "Kinderagenda",
    tagline: "Days out and activities for kids across Switzerland",
    homeDesc: "Courses, workshops, museums, theatre and markets for children and families across Switzerland, updated continuously.",
    upcoming: "Coming up", places: "Places", none: "No activities listed at the moment.",
    placeTitle: (n: string) => `Things to do with kids in ${n} – Kinderagenda`,
    placeDesc: (n: string) => `Activities for children and families in ${n}: workshops, museums, sport, theatre and more.`,
    placeH1: (n: string) => `With kids in ${n}`,
    when: "When", where: "Where", age: "Age", price: "Price",
    register: "Register", source: "Source", allIn: "All activities in",
    years: "years", ageFrom: (n: number) => `${n}+ years`, ageTo: (n: number) => `up to ${n} years`, free: "Free",
    demo: "Preview with made-up sample data – not public.",
  },
} satisfies Record<Lang, unknown>;
