// Erfundene Beispieldaten NUR für DEMO=1. Werden nie veröffentlicht (noindex + Hinweis).
import type { Place, Category, EventItem } from "./types";

export const demoPlaces: Place[] = [
  { id: "p1", name_de: "Freiburg", name_fr: "Fribourg", slug_de: "freiburg", slug_fr: "fribourg" },
  { id: "p2", name_de: "Murten", name_fr: "Morat", slug_de: "murten", slug_fr: "morat" },
  { id: "p3", name_de: "Bulle", name_fr: "Bulle", slug_de: "bulle", slug_fr: "bulle" },
];

export const demoCategories: Category[] = [
  { key: "museum", name_de: "Museum", name_fr: "Musée" },
  { key: "workshop", name_de: "Workshop", name_fr: "Atelier" },
  { key: "sport", name_de: "Sport", name_fr: "Sport" },
  { key: "markt", name_de: "Markt", name_fr: "Marché" },
];

const day = (n: number, h: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  d.setUTCHours(h, 0, 0, 0);
  return d.toISOString();
};

const base = { source_url: "https://example.org/beispiel", address: null, all_day: false, organizer_name: null, registration_url: null, price_note: null, ends_at: null };

export const demoEvents: EventItem[] = [
  { ...base, id: "e1", slug: "beispiel-bastelnachmittag-freiburg", title: "Beispiel: Bastelnachmittag", lang: "de",
    summary_de: "Erfundenes Beispiel. Kinder basteln aus Altpapier kleine Figuren.", summary_fr: "Exemple inventé. Les enfants bricolent de petites figurines en papier recyclé.",
    starts_at: day(3, 13), place_id: "p1", venue_name: "Beispiel-Saal", age_min: 5, age_max: 10, price_chf: 10, categories: ["workshop"] },
  { ...base, id: "e2", slug: "exemple-visite-musee-fribourg", title: "Exemple : visite du musée en famille", lang: "fr",
    summary_de: null, summary_fr: "Exemple inventé. Une visite guidée adaptée aux familles.",
    starts_at: day(5, 9), place_id: "p1", venue_name: "Musée d'exemple", age_min: 6, age_max: null, price_chf: null, price_note: "Prix à confirmer", categories: ["museum"] },
  { ...base, id: "e3", slug: "beispiel-kinderflohmarkt-freiburg", title: "Beispiel: Kinderflohmarkt", lang: "de",
    summary_de: "Erfundenes Beispiel. Kinder verkaufen Spielsachen und Bücher.", summary_fr: "Exemple inventé. Les enfants vendent jouets et livres.",
    starts_at: day(9, 8), place_id: "p1", venue_name: null, age_min: null, age_max: null, price_chf: 0, categories: ["markt"] },
  { ...base, id: "e4", slug: "beispiel-schwimmkurs-murten", title: "Beispiel: Schnupper-Schwimmkurs", lang: "de",
    summary_de: "Erfundenes Beispiel. Erste Schritte im Wasser für Kleinkinder.", summary_fr: null,
    starts_at: day(4, 14), place_id: "p2", venue_name: "Beispiel-Bad", age_min: 3, age_max: 6, price_chf: 25, categories: ["sport"] },
  { ...base, id: "e5", slug: "beispiel-familienkonzert-freiburg", title: "Beispiel: Familienkonzert", lang: "de",
    summary_de: "Erfundenes Beispiel. Kurzes Konzert zum Mitsingen.", summary_fr: "Exemple inventé. Un court concert pour chanter ensemble.",
    starts_at: day(12, 15), place_id: "p1", venue_name: "Beispiel-Aula", age_min: 4, age_max: 12, price_chf: 5, categories: ["workshop"] },
];
