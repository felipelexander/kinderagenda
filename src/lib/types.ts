export const LANGS = ["de", "fr", "it", "en"] as const;
export type Lang = (typeof LANGS)[number];
export const PREFIXED_LANGS = LANGS.filter((l) => l !== "de"); // Deutsch ohne Präfix

type PerLang<K extends string, V> = { [L in Lang as `${K}_${L}`]: V };

export type Place = { id: string; canton: string } & PerLang<"name", string> & PerLang<"slug", string>;
export type Category = { key: string } & PerLang<"name", string>;

export type EventItem = {
  id: string;
  slug: string;
  source_url: string;
  title: string;
  lang: Lang;
  starts_at: string;
  ends_at: string | null;
  all_day: boolean;
  place_id: string | null;
  zip: string | null;
  locality: string | null;
  canton: string | null;
  venue_name: string | null;
  address: string | null;
  age_min: number | null;
  age_max: number | null;
  price_chf: number | null;
  price_note: string | null;
  registration_url: string | null;
  organizer_name: string | null;
  source_label: string | null;
  own_offer: boolean;
  camp_kind?: string | null; // gesetzt bei Camps (daycamp.ch), siehe lib/indexing.ts
  attraction_id: string | null;
  lat: number | null;
  lon: number | null;
  categories: string[];
  // Nur bei Serien (mehrere Termine, eine Seite): alle Termine und die alten Termin-Slugs.
  dates?: { starts_at: string; ends_at: string | null; all_day: boolean; source_url: string; registration_url: string | null }[];
  aliases?: string[];
  past?: boolean; // Termin(e) vorbei: Seite bleibt mit Hinweis, erscheint in keiner Liste
} & PerLang<"summary", string | null>;

export type Hike = {
  id: string;
  slug: string;
  name: string;
  canton: string;
  locality: string;
  start_point: string | null;
  end_point: string | null;
  transport_stop: string | null;
  distance_km: number | null;
  ascent_m: number | null;
  descent_m: number | null;
  duration_min: number | null;
  min_age: number | null;
  stroller_ok: boolean | null;
  season: string | null;
  highlights: string[];
  highlights_fr: string[];
  highlights_it: string[];
  highlights_en: string[];
  source_urls: string[];
  stay_venue: string | null;
  stay_url: string | null;
  lat: number | null;
  lon: number | null;
} & PerLang<"summary", string | null>;

export type AttractionKind = "museum" | "science" | "zoo" | "castle" | "experience" | "farm" | "bath" | "indoor" | "nature";
export type Attraction = {
  id: string;
  slug: string;
  name: string;
  kind: AttractionKind;
  canton: string;
  locality: string;
  address: string | null;
  website: string | null;
  age_min: number | null;
  age_max: number | null;
  rain_ok: boolean | null;
  stroller_ok: boolean | null;
  duration_hint: string | null;
  highlights: string[];
  highlights_fr: string[];
  highlights_it: string[];
  highlights_en: string[];
  source_urls: string[];
  lat: number | null;
  lon: number | null;
  image_url: string | null;
  image_page: string | null;
  image_author: string | null;
  image_license: string | null;
  image_license_url: string | null;
  // Kindergeburtstag (kinderagenda-birthdaycheck): nur Angaben mit wörtlichem Zitat der offiziellen Seite
  birthday_info?: BirthdayInfo | null;
} & PerLang<"summary", string | null>;
export type BirthdayInfo = { result: string; offer?: boolean; offer_quote?: string; source?: string | null; price?: string; price_quote?: string;
  booking_required?: boolean; program_de?: string; program_fr?: string; program_quote?: string };
