import { createClient } from "@supabase/supabase-js";
import type { Lang, Place, Category, EventItem } from "./types";
import { hasLang } from "./i18n";
import { demoPlaces, demoCategories, demoEvents } from "./demo";
import { groupSeries } from "./series";

// Eine Themenseite erscheint erst ab so vielen echten Einträgen (leere Seiten schaden).
export const MIN_EVENTS_PER_PAGE = Number(import.meta.env.MIN_EVENTS_PER_PAGE ?? 3);
export const IS_DEMO = import.meta.env.DEMO === "1" || process.env.DEMO === "1";

interface Data { places: Place[]; categories: Category[]; events: EventItem[]; pastEvents: EventItem[] }
let cache: Promise<Data> | null = null;

export function loadData(): Promise<Data> {
  cache ??= IS_DEMO ? Promise.resolve({ places: demoPlaces, categories: demoCategories, events: demoEvents, pastEvents: [] }) : fromSupabase();
  return cache;
}

async function fromSupabase(): Promise<Data> {
  const url = import.meta.env.PUBLIC_SUPABASE_URL;
  const key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    console.warn("[kinderagenda] Keine Supabase-Zugangsdaten – baue ohne Events. Für eine Vorschau: npm run demo");
    return { places: [], categories: [], events: [], pastEvents: [] };
  }
  const sb = createClient(url, key, { db: { schema: "kinderagenda" } });
  const now = new Date().toISOString();
  // Vergangene Events bis 18 Monate zurück: nur für ihre eigene Seite (Hinweis «vorbei»).
  // 18 statt 12 Monate (25.12.2026): Ein Jahresanlass wird oft erst kurz vorher angekündigt;
  // so bleibt seine Seite stehen, bis die nächste Ausgabe da ist und dieselbe Adresse übernimmt.
  const since = new Date(Date.now() - 548 * 864e5).toISOString();
  const [p, c, e] = await Promise.all([
    sb.from("places").select("id,canton,name_de,name_fr,name_it,name_en,slug_de,slug_fr,slug_it,slug_en"),
    sb.from("categories").select("key,name_de,name_fr,name_it,name_en"),
    sb.from("events")
      .select("id,slug,source_url,title,lang,summary_de,summary_fr,summary_it,summary_en,starts_at,ends_at,all_day,place_id,zip,locality,canton,venue_name,address,age_min,age_max,price_chf,price_note,registration_url,organizer_name,source_label,own_offer,attraction_id,lat,lon,camp_kind,event_categories(categories(key))")
      .eq("status", "published")
      .or(`ends_at.gte.${since},and(ends_at.is.null,starts_at.gte.${since})`)
      .order("starts_at"),
  ]);
  // Ein Fehler bricht den Build ab, statt still eine leere Website zu veröffentlichen.
  for (const r of [p, c, e]) if (r.error) throw new Error(`Supabase: ${r.error.message}`);
  const events = (e.data ?? []).map((row: any) => ({
    ...row,
    price_chf: row.price_chf == null ? null : Number(row.price_chf),
    categories: (row.event_categories ?? []).map((x: any) => x.categories?.key).filter(Boolean),
  })) as EventItem[];
  const { upcoming, past } = groupSeries(events, now);
  return { places: p.data as Place[], categories: c.data as Category[], events: upcoming, pastEvents: past };
}


import { hasLang } from "./i18n";
// Einträge eines Orts, die es in dieser Sprache gibt.
export const eventsAt = (events: EventItem[], placeId: string, lang: Lang) =>
  events.filter((e) => e.place_id === placeId && hasLang(e, lang));
// Eine Ortsseite gibt es pro Sprache nur ab MIN_EVENTS_PER_PAGE Einträgen.
export const placeHasPage = (events: EventItem[], placeId: string, lang: Lang) =>
  eventsAt(events, placeId, lang).length >= MIN_EVENTS_PER_PAGE;

// Kantons- und Ortsseiten: nur mit genug Einträgen in der jeweiligen Sprache
export const cantonEvents = (events: EventItem[], code: string, lang: Lang) => events.filter((e) => e.canton === code && hasLang(e, lang));
export const localityEvents = (events: EventItem[], code: string, loc: string, lang: Lang) =>
  events.filter((e) => e.canton === code && e.locality === loc && hasLang(e, lang));
// Jeder Kanton hat eine Seite; indexiert wird sie erst ab MIN_EVENTS_PER_PAGE Einträgen.
export const cantonIndexable = (events: EventItem[], code: string, lang: Lang) => cantonEvents(events, code, lang).length >= MIN_EVENTS_PER_PAGE;
export function cantonsWithPage(events: EventItem[], lang: Lang) {
  const codes = [...new Set(events.map((e) => e.canton).filter(Boolean) as string[])];
  return codes.filter((c) => cantonEvents(events, c, lang).length >= MIN_EVENTS_PER_PAGE);
}
export function localitiesWithPage(events: EventItem[], code: string, lang: Lang) {
  const locs = [...new Set(cantonEvents(events, code, lang).map((e) => e.locality).filter(Boolean) as string[])];
  return locs.filter((l) => localityEvents(events, code, l, lang).length >= MIN_EVENTS_PER_PAGE);
}
