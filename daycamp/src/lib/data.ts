// Daycamps aus denselben Daten wie familymap.ch (Schema kinderagenda, nur veröffentlichte Einträge).
// Ein Event ist ein Daycamp, wenn camp_kind = 'day' ist, oder – solange es nicht eingeordnet ist –
// wenn der Titel es eindeutig sagt (gleiche Regel wie der Filter «Day Camps» auf familymap.ch).
import { createClient } from "@supabase/supabase-js";
import type { EventItem } from "../../../src/lib/types";
import { campTypes } from "../../../src/lib/special";
import { groupSeries } from "../../../src/lib/series";
import { hasLang } from "../../../src/lib/i18n";
import { demoDayCamps } from "./demo";
import type { DcLang } from "./site";

export const IS_DEMO = import.meta.env.DEMO === "1" || process.env.DEMO === "1";
export const MIN_PER_PAGE = Number(import.meta.env.MIN_EVENTS_PER_PAGE ?? 3);

export type DayCamp = EventItem & {
  camp_kind: "day" | "overnight" | "family" | null;
  day_start: string | null;
  day_end: string | null;
  half_day: boolean | null;
  lunch_included: boolean | null;
};

const BASE = "id,slug,source_url,title,lang,summary_de,summary_fr,summary_it,summary_en,starts_at,ends_at,all_day,place_id,zip,locality,canton,venue_name,address,age_min,age_max,price_chf,price_note,registration_url,organizer_name,source_label,own_offer,attraction_id,lat,lon,event_categories(categories(key))";
const EXTRA = "camp_kind,day_start,day_end,half_day,lunch_included";

export const isDayCamp = (e: DayCamp) =>
  e.camp_kind === "day" || (e.camp_kind == null && campTypes(e, "de").includes("day"));

let cache: Promise<DayCamp[]> | null = null;
export function loadDayCamps(): Promise<DayCamp[]> {
  cache ??= IS_DEMO ? Promise.resolve(demoDayCamps) : fromSupabase();
  return cache;
}

async function fromSupabase(): Promise<DayCamp[]> {
  const url = import.meta.env.PUBLIC_SUPABASE_URL;
  const key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    console.warn("[daycamp] Keine Supabase-Zugangsdaten – baue ohne Einträge. Für eine Vorschau: npm run demo:daycamp");
    return [];
  }
  const sb = createClient(url, key, { db: { schema: "kinderagenda" } });
  const now = new Date().toISOString();
  // Alle Kategorien teilen sich das API-Limit. Erst nach dem Abruf filtern.
  async function query(cols: string) {
    const rows: Record<string, unknown>[] = [];
    let total = Infinity;
    const pageSize = 500;
    for (;;) {
      const { data, error, count } = await sb.from("events")
        .select(cols, rows.length ? {} : { count: "exact" })
        .eq("status", "published").gte("starts_at", now)
        .order("starts_at").order("id")
        .range(rows.length, rows.length + pageSize - 1);
      if (error) return { data: null, error };
      if (count != null) total = count;
      if (!data.length) {
        if (Number.isFinite(total) && rows.length < total) throw new Error("Unvollständiger Daycamp-Abruf");
        break;
      }
      rows.push(...data);
      if (rows.length >= total) break;
    }
    return { data: rows, error: null };
  }
  let r = await query(`${BASE},${EXTRA}`);
  // Solange Migration 0026 nicht eingespielt ist, fehlen die neuen Spalten: dann ohne sie bauen.
  if (r.error && /column/i.test(r.error.message)) {
    console.warn("[daycamp] Spalten aus 0026 fehlen noch – baue ohne Zeiten/Mittagessen.");
    r = await query(BASE);
  }
  if (r.error) throw new Error(`Supabase: ${r.error.message}`); // lieber kein Build als eine leere Website
  const rows = (r.data ?? []).map((row: any) => ({
    camp_kind: null, day_start: null, day_end: null, half_day: null, lunch_included: null,
    ...row,
    price_chf: row.price_chf == null ? null : Number(row.price_chf),
    categories: (row.event_categories ?? []).map((x: any) => x.categories?.key).filter(Boolean),
  })) as DayCamp[];
  return groupDayCamps(rows, now);
}

// A single card must not mask different prices, age ranges or care times.
export function groupDayCamps(rows: DayCamp[], now: string): DayCamp[] {
  const camps = rows.filter(isDayCamp);
  const bySlug = new Map(camps.map(c=>[c.slug,c]));
  const { upcoming } = groupSeries(camps, now);
  return (upcoming as DayCamp[]).flatMap(c=>{
    if (!c.dates || !c.aliases) return [c];
    const members = c.aliases.map(slug=>bySlug.get(slug)!);
    const variants = new Set(members.map(m=>JSON.stringify([
      m.price_chf,m.price_note,m.age_min,m.age_max,m.day_start,m.day_end,m.lunch_included,m.half_day,
    ])));
    return variants.size>1 ? members : [c];
  }).sort((a,b)=>a.starts_at.localeCompare(b.starts_at));
}

// Angebote des Betreibers und seiner Beteiligungen (friLingue, Family Hostel, Futurekids) – sichtbar markiert, sonst gleich behandelt.
const OWN = /futurekids|frilingue|family hostel/i;
export const isOwn = (e: DayCamp) => e.own_offer || OWN.test(`${e.organizer_name ?? ""} ${e.title}`);

export const inLang = (xs: DayCamp[], lang: DcLang) => xs.filter((e) => hasLang(e, lang));
export const inCanton = (xs: DayCamp[], code: string, lang: DcLang) => inLang(xs, lang).filter((e) => e.canton === code);
export function cantonsWithPage(xs: DayCamp[], lang: DcLang) {
  const codes = [...new Set(inLang(xs, lang).map((e) => e.canton).filter(Boolean) as string[])];
  return codes.filter((c) => inCanton(xs, c, lang).length >= MIN_PER_PAGE).sort();
}
