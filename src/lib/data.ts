import { createClient } from "@supabase/supabase-js";
import type { Lang, Place, Category, EventItem } from "./types";
import { hasLang } from "./i18n";
import { demoPlaces, demoCategories, demoEvents } from "./demo";

// Eine Themenseite erscheint erst ab so vielen echten Einträgen (leere Seiten schaden).
export const MIN_EVENTS_PER_PAGE = Number(import.meta.env.MIN_EVENTS_PER_PAGE ?? 3);
export const IS_DEMO = import.meta.env.DEMO === "1" || process.env.DEMO === "1";

interface Data { places: Place[]; categories: Category[]; events: EventItem[] }
let cache: Promise<Data> | null = null;

export function loadData(): Promise<Data> {
  cache ??= IS_DEMO ? Promise.resolve({ places: demoPlaces, categories: demoCategories, events: demoEvents }) : fromSupabase();
  return cache;
}

async function fromSupabase(): Promise<Data> {
  const url = import.meta.env.PUBLIC_SUPABASE_URL;
  const key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    console.warn("[kinderagenda] Keine Supabase-Zugangsdaten – baue ohne Events. Für eine Vorschau: npm run demo");
    return { places: [], categories: [], events: [] };
  }
  const sb = createClient(url, key, { db: { schema: "kinderagenda" } });
  const now = new Date().toISOString();
  const [p, c, e] = await Promise.all([
    sb.from("places").select("id,canton,name_de,name_fr,name_it,name_en,slug_de,slug_fr,slug_it,slug_en"),
    sb.from("categories").select("key,name_de,name_fr,name_it,name_en"),
    sb.from("events")
      .select("id,slug,source_url,title,lang,summary_de,summary_fr,summary_it,summary_en,starts_at,ends_at,all_day,place_id,zip,locality,canton,venue_name,address,age_min,age_max,price_chf,price_note,registration_url,organizer_name,event_categories(categories(key))")
      .eq("status", "published")
      .or(`ends_at.gte.${now},and(ends_at.is.null,starts_at.gte.${now})`)
      .order("starts_at"),
  ]);
  // Ein Fehler bricht den Build ab, statt still eine leere Website zu veröffentlichen.
  for (const r of [p, c, e]) if (r.error) throw new Error(`Supabase: ${r.error.message}`);
  const events = (e.data ?? []).map((row: any) => ({
    ...row,
    price_chf: row.price_chf == null ? null : Number(row.price_chf),
    categories: (row.event_categories ?? []).map((x: any) => x.categories?.key).filter(Boolean),
  })) as EventItem[];
  return { places: p.data as Place[], categories: c.data as Category[], events };
}


import { hasLang } from "./i18n";
// Einträge eines Orts, die es in dieser Sprache gibt.
export const eventsAt = (events: EventItem[], placeId: string, lang: Lang) =>
  events.filter((e) => e.place_id === placeId && hasLang(e, lang));
// Eine Ortsseite gibt es pro Sprache nur ab MIN_EVENTS_PER_PAGE Einträgen.
export const placeHasPage = (events: EventItem[], placeId: string, lang: Lang) =>
  eventsAt(events, placeId, lang).length >= MIN_EVENTS_PER_PAGE;
