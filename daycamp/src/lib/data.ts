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

export type DayCamp = Omit<EventItem,"dates"> & {
  dates?: DayCamp[];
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

// Remove only known session markers. Keep the original name on every option.
function program(c: DayCamp) {
  const title = c.title.trim();
  switch (c.organizer_name) {
    case "Futurekids": return title.split(" · ")[0];
    case "Ecolint": return title.replace(/ - (Half Day|\d+ to \d+ years old)$/i, "");
    case "TechLabs": return title.replace(/ \| Age \d+-\d+ \| .*$/, "");
    case "filmkids": return title.replace(/ am (Morgen|Nachmittag)$/, "");
    case "Helvetic Institute": return title.replace(/ - Week \d+$/, "");
    case "CAMP4you": return title.replace(/Sommerwoche \d+$/, "Sommerwoche");
    case "friLingue / Family Hostel": return title.replace(/ – (Frühling|Sommer|Herbst|Winter)$/, "");
    case "CPV Genève": return title.replace(/(Petits Lapins|Chasse aux Oeufs) \d+$/, "$1");
    case "Tchouk Loisir": return title.replace(/ pour les \d+ à \d+ ans$/, "");
    default: return title;
  }
}

// Grosse Kettenanbieter sollen die Übersicht nicht dominieren (Entscheid Philipp, 21.12.2026):
// höchstens CAP_SHARE aller angezeigten Termine. Ausgewählt wird reihum nach Kanton, je Kanton die
// nächsten Termine zuerst, damit jede Region einige behält. Die Daten in Supabase bleiben unverändert.
const CAPPED = [/^ms ?sports\b/i];
const CAP_SHARE = 0.2;
const isCapped = (c: DayCamp) =>
  CAPPED.some(re => re.test(c.organizer_name ?? "")) || /(^|\.)mssports\.ch$/i.test(safeHost(c.source_url));
function safeHost(u: string) { try { return new URL(u).hostname; } catch { return ""; } }

export function capLargeProviders(camps: DayCamp[]): DayCamp[] {
  const capped = camps.filter(isCapped);
  const rest = camps.filter(c => !isCapped(c));
  const max = Math.floor(CAP_SHARE * rest.length / (1 - CAP_SHARE));
  if (capped.length <= max) return camps;
  const byCanton = new Map<string, DayCamp[]>();
  for (const c of capped) {
    const k = c.canton ?? "";
    if (!byCanton.has(k)) byCanton.set(k, []);
    byCanton.get(k)!.push(c);
  }
  const queues = [...byCanton.entries()].sort(([a],[b]) => a.localeCompare(b))
    .map(([,xs]) => xs.sort((a,b) => a.starts_at.localeCompare(b.starts_at) || a.slug.localeCompare(b.slug)));
  const keep = new Set<DayCamp>();
  for (let i = 0; keep.size < max; i++) {
    let added = false;
    for (const q of queues) {
      if (keep.size >= max) break;
      if (q[i]) { keep.add(q[i]); added = true; }
    }
    if (!added) break;
  }
  return camps.filter(c => !isCapped(c) || keep.has(c));
}

export function groupDayCamps(rows: DayCamp[], now: string): DayCamp[] {
  const camps = capLargeProviders(rows.filter(c => isDayCamp(c) && (c.ends_at ?? c.starts_at) >= now)).map(localCopy);
  // Retain previously published series URLs as well as individual links.
  const legacy = new Map<string,string>();
  for (const series of groupSeries(camps,now).upcoming) {
    if (series.aliases?.length) legacy.set(series.aliases[0],series.slug);
  }
  const groups = new Map<string,DayCamp[]>();
  for (const c of camps) {
    const venue = c.venue_name?.replace(/^BASEL \| /i,"") || "";
    const key = JSON.stringify([c.organizer_name || new URL(c.source_url).hostname,
      program(c),c.canton,c.organizer_name==="Tchouk Loisir" && venue ? venue : c.locality,venue,c.address || ""]).toLowerCase();
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key)!.push(c);
  }
  return [...groups.values()].map(group=>{
    group.sort((a,b)=>a.starts_at.localeCompare(b.starts_at) || a.slug.localeCompare(b.slug));
    const first=group[0];
    const urls=group.flatMap(c=>[legacy.get(c.slug),c.slug].filter((x):x is string=>!!x));
    const slug=urls[0];
    return {...first, slug, aliases:urls.slice(1),
      title:group.length>1 ? program(first) : first.title,
      dates:group.length>1 ? group : undefined,
      categories:[...new Set(group.flatMap(c=>c.categories))]};
  }).sort((a,b)=>a.starts_at.localeCompare(b.starts_at));
}

// Angebote des Betreibers und seiner Beteiligungen (friLingue, Family Hostel, Futurekids) – sichtbar markiert, sonst gleich behandelt.
const OWN = /futurekids|frilingue|family hostel/i;
export const isOwn = (e: DayCamp) => e.own_offer || OWN.test(`${e.organizer_name ?? ""} ${e.title}`);

export const inLang = (xs: DayCamp[], lang: DcLang) => xs.filter((e) => hasLang(e, lang));
export const inCanton = (xs: DayCamp[], code: string, lang: DcLang) => inLang(xs, lang).filter((e) => e.canton === code);
export function cantonsWithPage(xs: DayCamp[], lang: DcLang) {
  const codes = [...new Set(inLang(xs, lang).map((e) => e.canton).filter(Boolean) as string[])];
  return codes.filter((c) => inCanton(xs, c, lang).reduce((n,x)=>n+(x.dates?.length ?? 1),0) >= MIN_PER_PAGE).sort();
}

// Supply factual local copy when the provider only publishes DE/FR.
function localCopy(c:DayCamp):DayCamp {
  const years=c.summary_de?.match(/Jahrgänge (20\d\d) bis (20\d\d)/);
  const place=[c.venue_name,c.locality].filter(Boolean).join(", ");
  const activity=([
    [/SPIKE|robot/i,"Build and program robots","Costruire e programmare robot"],
    [/Minecraft|Roblox|Coding/i,"Explore coding through games","Scoprire la programmazione attraverso i giochi"],
    [/AI Studio/i,"Creative projects with artificial intelligence","Progetti creativi con l’intelligenza artificiale"],
    [/Tanz|dance|groove/i,"Dance and movement","Danza e movimento"],
    [/football|fussball|foot kids/i,"Football training and games","Allenamento e partite di calcio"],
    [/bike/i,"Cycling activities","Attività in bicicletta"],
    [/reiten|pferde/i,"Horse riding","Equitazione"],
    [/film|photo/i,"Creative media workshop","Laboratorio creativo multimediale"],
    [/sportcamp|multi-sport/i,"A mix of sports and group activities","Sport e attività di gruppo"],
    [/friLingue|German Camp|Language Camp/i,"Language activities","Attività linguistiche"]
  ] as const).find(([test])=>test.test(c.title));
  const org=c.organizer_name;
  return {...c,
    summary_en:c.summary_en || [activity?.[1]||"Day camp",org&&"with "+org,place&&"at "+place].filter(Boolean).join(" ")+(years?`. For children born in ${years[1]}–${years[2]}.`:"."),
    summary_it:c.summary_it || [activity?.[2]||"Campo diurno",org&&"con "+org,place&&"presso "+place].filter(Boolean).join(" ")+(years?`. Per i nati dal ${years[1]} al ${years[2]}.`:".")};
}
