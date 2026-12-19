// Tagescamps aus denselben Daten wie familymap.ch (Schema kinderagenda, nur veröffentlichte Einträge).
// Ein Event ist ein Tagescamp, wenn camp_kind = 'day' ist, oder – solange es nicht eingeordnet ist –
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
  const query = (cols: string) => sb.from("events").select(cols).eq("status", "published").gte("starts_at", now).order("starts_at");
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
  const { upcoming } = groupSeries(rows.filter(isDayCamp), now);
  return upcoming as DayCamp[];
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

// ---- Filter (19.12.2026): Art des Camps und Ferienzeit, nur aus belegten Angaben abgeleitet ----

export type CampTheme = "sport" | "tech" | "creative" | "nature" | "language";
export const CAMP_THEMES: CampTheme[] = ["sport", "tech", "creative", "nature", "language"];
const THEME_CATS: Record<CampTheme, string[]> = {
  sport: ["sport"], tech: ["technik"], creative: ["workshop", "musik", "theater", "kochen"], nature: ["natur"], language: ["sprachcamp"],
};
const THEME_RE: Record<CampTheme, RegExp> = {
  sport: /sport|fussball|football|calcio|tennis|unihockey|basket|hand ?ball|volley|tchouk|schwimm|natation|klettern|escalade|tanz|danse|judo|karate|reit|équitation|ski|polysport|multisport|bike|velo|vtt|leichtathletik|athlétisme|zirkus|cirque|circus/i,
  tech: /robot|program|coding|code|informati|minecraft|lego|stem|steam|science|wissenschaft|forsch|techni|ingenieur|engineer|game design|ki\b|\bai\b|labor|lab\b|chemie|chimie|physi|inventor/i,
  creative: /kreativ|créati|kunst|\bart\b|arts|mal(en|kurs)|dessin|peinture|theater|théâtre|musik|musique|music|tanz|film|foto|photo|basteln|bricolage|zirkus|cirque|kochen|cuisine|backen|nähen|couture|design/i,
  nature: /natur|nature|wald|forêt|bauernhof|ferme|tier|animaux|animal|zoo|garten|jardin|outdoor|abenteuer|aventure|pfadi|scout/i,
  language: /sprach|language|langue|english|englisch|anglais|französisch|français|deutsch|allemand|italien|bilingu/i,
};
export function campThemes(e: DayCamp): CampTheme[] {
  const cats = new Set(e.categories ?? []);
  // Nur Kategorie und Titel: Zusammenfassungen enthalten zu viele Zufallstreffer («inventé», «Spiel» …)
  return CAMP_THEMES.filter((k) => THEME_CATS[k].some((c) => cats.has(c)) || THEME_RE[k].test(e.title));
}

// Ferienzeit aus dem Startdatum (Zeitzone Zürich). Die Schulferien sind je Kanton verschieden, darum grobe Zeiträume.
export type Period = "christmas" | "winter" | "spring" | "summer" | "autumn";
export const PERIODS: Period[] = ["winter", "spring", "summer", "autumn", "christmas"];
export function periodOf(iso: string): Period {
  const [m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich", month: "numeric", day: "numeric" })
    .formatToParts(new Date(iso)).filter((p) => p.type === "month" || p.type === "day").map((p) => Number(p.value));
  if (m === 12 || (m === 1 && d <= 10)) return "christmas";
  if (m <= 2 || (m === 3 && d <= 15)) return "winter";
  if (m <= 5) return "spring";
  if (m <= 8) return "summer";
  return "autumn";
}
export const monthKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich", year: "numeric", month: "2-digit" }).format(new Date(iso)).slice(0, 7);
export const monthLabel = (lang: DcLang, key: string) =>
  new Intl.DateTimeFormat(`${lang}-CH`, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${key}-15T12:00:00Z`));

// Eine kurze Zahl für die Startseite: wie viele Anbieter und Kantone
export function stats(xs: DayCamp[]) {
  return {
    camps: xs.length,
    providers: new Set(xs.map((e) => (e.organizer_name ?? "").toLowerCase().replace(/[^a-z]/g, "") || e.source_url)).size,
    cantons: new Set(xs.map((e) => e.canton).filter(Boolean)).size,
  };
}
