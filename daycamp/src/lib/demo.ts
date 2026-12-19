// Erfundene Beispiele NUR für DEMO=1 (noindex + Hinweis). Werden nie veröffentlicht.
import type { DayCamp } from "./data";

const monday = (weeks: number, h: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + ((8 - d.getUTCDay()) % 7) + weeks * 7);
  d.setUTCHours(h, 0, 0, 0);
  return d.toISOString();
};
const friday = (weeks: number, h: number) => {
  const d = new Date(monday(weeks, h));
  d.setUTCDate(d.getUTCDate() + 4);
  return d.toISOString();
};

const base = {
  source_label: null, own_offer: false, attraction_id: null, zip: null, address: null, all_day: false, place_id: null,
  registration_url: "https://example.org/anmeldung", source_url: "https://example.org/beispiel", price_note: null,
  venue_name: null, lat: null, lon: null, categories: [] as string[], camp_kind: "day" as const,
  summary_it: null, summary_en: null, half_day: null, lunch_included: null, day_start: "08:30", day_end: "17:00",
};

const camp = (id: string, title: string, canton: string, locality: string, w: number, age: [number, number], price: number | null, de: string, fr: string, extra: Partial<DayCamp> = {}): DayCamp =>
  ({ ...base, id, slug: `beispiel-${id}`, title, lang: "de", canton, locality, starts_at: monday(w, 7), ends_at: friday(w, 16),
    age_min: age[0], age_max: age[1], price_chf: price, organizer_name: "Beispiel-Anbieter", summary_de: de, summary_fr: fr, ...extra });

export const demoDayCamps: DayCamp[] = [
  camp("zh1", "Beispiel: Robotik-Tagescamp", "ZH", "Zürich", 1, [7, 12], 520, "Erfundenes Beispiel. Eine Woche bauen und programmieren.", "Exemple inventé. Une semaine pour construire et programmer.", { lunch_included: true }),
  camp("zh2", "Beispiel: Fussball-Daycamp", "ZH", "Winterthur", 2, [6, 13], 390, "Erfundenes Beispiel. Training, Turnier und Spiele.", "Exemple inventé. Entraînement, tournoi et jeux.", { lunch_included: false }),
  camp("zh3", "Beispiel: Natur-Tagescamp im Wald", "ZH", "Uster", 3, [5, 10], 350, "Erfundenes Beispiel. Feuer machen, Hütten bauen, Tiere beobachten.", "Exemple inventé. Faire du feu, construire des cabanes, observer les animaux.", { half_day: true }),
  camp("be1", "Beispiel: Kreativ-Daycamp", "BE", "Bern", 1, [6, 12], 460, "Erfundenes Beispiel. Malen, Theater und Musik.", "Exemple inventé. Peinture, théâtre et musique."),
  camp("ge1", "Exemple : camp de jour multisport", "GE", "Genève", 2, [6, 12], 420, "Erfundenes Beispiel. Jeden Tag eine andere Sportart.", "Exemple inventé. Un sport différent chaque jour.", { lang: "fr", lunch_included: true }),
  camp("vs1", "Beispiel: Family Hostel mit Daycamp", "VS", "Liddes", 4, [4, 12], null, "Erfundenes Beispiel. Eltern machen Ferien, Kinder sind tagsüber im Daycamp.", "Exemple inventé. Les parents en vacances, les enfants au camp de jour.", { own_offer: true, price_note: "Preis auf Anfrage" }),
];
