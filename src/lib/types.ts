export type Lang = "de" | "fr";
export const LANGS: Lang[] = ["de", "fr"];

export interface Place {
  id: string;
  name_de: string;
  name_fr: string;
  slug_de: string;
  slug_fr: string;
}

export interface Category {
  key: string;
  name_de: string;
  name_fr: string;
}

export interface EventItem {
  id: string;
  slug: string;
  source_url: string;
  title: string;
  lang: string;
  summary_de: string | null;
  summary_fr: string | null;
  starts_at: string;
  ends_at: string | null;
  all_day: boolean;
  place_id: string | null;
  venue_name: string | null;
  address: string | null;
  age_min: number | null;
  age_max: number | null;
  price_chf: number | null;
  price_note: string | null;
  registration_url: string | null;
  organizer_name: string | null;
  categories: string[]; // category keys
}
