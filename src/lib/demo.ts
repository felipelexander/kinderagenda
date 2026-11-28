// Erfundene Beispieldaten NUR für DEMO=1. Werden nie veröffentlicht (noindex + Hinweis).
import type { Place, Category, EventItem } from "./types";

const place = (id: string, canton: string, n: [string, string, string, string], s: [string, string, string, string]): Place =>
  ({ id, canton, name_de: n[0], name_fr: n[1], name_it: n[2], name_en: n[3], slug_de: s[0], slug_fr: s[1], slug_it: s[2], slug_en: s[3] });

export const demoPlaces: Place[] = [
  place("p1", "FR", ["Freiburg", "Fribourg", "Friburgo", "Fribourg"], ["freiburg", "fribourg", "friburgo", "fribourg"]),
  place("p2", "ZH", ["Zürich", "Zurich", "Zurigo", "Zurich"], ["zuerich", "zurich", "zurigo", "zurich"]),
  place("p3", "TI", ["Lugano", "Lugano", "Lugano", "Lugano"], ["lugano", "lugano", "lugano", "lugano"]),
];

export const demoCategories: Category[] = [
  { key: "workshop", name_de: "Workshop", name_fr: "Atelier", name_it: "Laboratorio", name_en: "Workshop" },
  { key: "museum", name_de: "Museum", name_fr: "Musée", name_it: "Museo", name_en: "Museum" },
];

const day = (n: number, h: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  d.setUTCHours(h, 0, 0, 0);
  return d.toISOString();
};

const base = { source_label: null, own_offer: false, attraction_id: null, zip: null, locality: null, canton: null, source_url: "https://example.org/beispiel", address: null, all_day: false, organizer_name: null, registration_url: null,
  price_note: null, ends_at: null, venue_name: null, summary_de: null, summary_fr: null, summary_it: null, summary_en: null, categories: [] };

// Texte in allen vier Sprachen, damit die Vorschau jede Sprache zeigt.
const all = (de: string, fr: string, it: string, en: string) => ({ summary_de: de, summary_fr: fr, summary_it: it, summary_en: en });

export const demoEvents: EventItem[] = [
  { ...base, id: "e1", slug: "beispiel-bastelnachmittag-freiburg", title: "Beispiel: Bastelnachmittag", lang: "de", starts_at: day(3, 13),
    place_id: "p1", locality: "Freiburg", canton: "FR", venue_name: "Beispiel-Saal", age_min: 5, age_max: 10, price_chf: 10, categories: ["workshop"],
    ...all("Erfundenes Beispiel. Kinder basteln aus Altpapier kleine Figuren.", "Exemple inventé. Les enfants bricolent des figurines en papier recyclé.",
      "Esempio inventato. I bambini creano figurine con carta riciclata.", "Made-up example. Children make small figures from recycled paper.") },
  { ...base, id: "e2", slug: "exemple-visite-musee-fribourg", title: "Exemple : visite du musée en famille", lang: "fr", starts_at: day(5, 9),
    place_id: "p1", locality: "Freiburg", canton: "FR", venue_name: "Musée d'exemple", age_min: 6, age_max: null, price_chf: null, price_note: "Prix à confirmer", categories: ["museum"],
    summary_fr: "Exemple inventé. Une visite guidée adaptée aux familles.", summary_en: "Made-up example. A guided tour for families." },
  { ...base, id: "e3", slug: "beispiel-kinderflohmarkt-freiburg", title: "Beispiel: Kinderflohmarkt", lang: "de", starts_at: day(9, 8),
    place_id: "p1", locality: "Freiburg", canton: "FR", age_min: null, age_max: null, price_chf: 0,
    ...all("Erfundenes Beispiel. Kinder verkaufen Spielsachen und Bücher.", "Exemple inventé. Les enfants vendent jouets et livres.",
      "Esempio inventato. I bambini vendono giochi e libri.", "Made-up example. Children sell toys and books.") },
  { ...base, id: "e4", slug: "beispiel-familienkonzert-freiburg", title: "Beispiel: Familienkonzert", lang: "de", starts_at: day(12, 15),
    place_id: "p1", locality: "Freiburg", canton: "FR", venue_name: "Beispiel-Aula", age_min: 4, age_max: 12, price_chf: 5,
    ...all("Erfundenes Beispiel. Kurzes Konzert zum Mitsingen.", "Exemple inventé. Un court concert pour chanter ensemble.",
      "Esempio inventato. Un breve concerto da cantare insieme.", "Made-up example. A short sing-along concert.") },
  { ...base, id: "e5", slug: "esempio-laboratorio-lugano", title: "Esempio: laboratorio di pittura", lang: "it", starts_at: day(6, 13),
    place_id: "p3", locality: "Lugano", canton: "TI", age_min: 6, age_max: 11, price_chf: 15,
    summary_it: "Esempio inventato. Pittura all'aperto sul lungolago.", summary_de: "Erfundenes Beispiel. Malen im Freien am Seeufer." },
  { ...base, id: "e6", slug: "example-storytime-zurich", title: "Example: English storytime", lang: "en", starts_at: day(4, 9),
    place_id: "p2", locality: "Zürich", canton: "ZH", age_min: 2, age_max: 5, price_chf: 0,
    summary_en: "Made-up example. Picture-book stories read in English.", summary_de: "Erfundenes Beispiel. Bilderbuchgeschichten auf Englisch." },
];
