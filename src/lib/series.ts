import type { EventItem, Lang } from "./types";
import { LANGS } from "./types";
import { slugify } from "./i18n";

// Dasselbe Event am selben Ort mit mehreren Terminen (Zirkus, Lesungen, Kurse, jährliche Märkte)
// wird eine Seite. Vorher hatte jeder Termin seine eigene Seite: 18 Seiten «Circo Knie»
// konkurrierten in Google miteinander und verschwanden einzeln, sobald ihr Termin vorbei war.
// Die Seite heisst nach Titel und Ort, die alten Termin-Adressen leiten dorthin weiter.
//
// Vergangene Events (bis 12 Monate) behalten ihre Seite mit dem Hinweis «vorbei», damit ein
// gutes Ranking (Mercatino Brione: Platz 4) nicht mit dem Datum verschwindet. Kommt dasselbe
// Event wieder (gleicher Titel und Ort), übernimmt die neue Ausgabe dieselbe Adresse.

// Jahreszahl und Ausgabe zählen nicht zum Titel: «Weihnachtsmarkt 2027» und «8. Weihnachtsmarkt»
// sind dieselbe Serie wie «Weihnachtsmarkt» und übernehmen ihre Adresse (25.12.2026).
export const seriesTitle = (t: string) =>
  t.replace(/\b(19|20)\d{2}\b/g, " ")
    .replace(/^\s*\d{1,3}\s*(\.|e|ème|ª|°|th|st|nd|rd)\s+/i, " ")
    .replace(/\s+[–-]\s*$/, "").replace(/\s+/g, " ").trim();

const key = (e: EventItem) =>
  [seriesTitle(e.title), e.venue_name ?? e.locality ?? "", e.canton ?? ""].map((s) => s.trim().toLowerCase()).join("|");

const same = <T,>(xs: T[]) => xs.every((x) => x === xs[0]);
const endOf = (e: EventItem) => e.ends_at ?? e.starts_at;

function merge(g: EventItem[], slug: string, aliases: string[], past: boolean): EventItem {
  const first = g[0];
  const merged: EventItem = {
    ...first,
    slug,
    past,
    dates: g.length > 1 ? g.map((e) => ({ starts_at: e.starts_at, ends_at: e.ends_at, all_day: e.all_day, source_url: e.source_url, registration_url: e.registration_url })) : undefined,
    aliases: aliases.filter((a) => a !== slug),
    categories: [...new Set(g.flatMap((e) => e.categories))],
    // Was nicht bei allen Terminen gleich ist, wird nicht für alle behauptet.
    price_chf: same(g.map((e) => e.price_chf)) ? first.price_chf : null,
    price_note: same(g.map((e) => e.price_note)) ? first.price_note : null,
    age_min: same(g.map((e) => e.age_min)) ? first.age_min : null,
    age_max: same(g.map((e) => e.age_max)) ? first.age_max : null,
    registration_url: same(g.map((e) => e.registration_url)) ? first.registration_url : null,
  };
  for (const l of LANGS as readonly Lang[]) {
    const k = `summary_${l}` as const;
    merged[k] ??= g.find((e) => e[k])?.[k] ?? null;
  }
  return merged;
}

export function groupSeries(events: EventItem[], now = new Date().toISOString()): { upcoming: EventItem[]; past: EventItem[] } {
  const groups = new Map<string, EventItem[]>();
  for (const e of events) {
    const k = key(e);
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }
  const used = new Set(events.map((e) => e.slug));
  const upcoming: EventItem[] = [];
  const past: EventItem[] = [];
  for (const g of groups.values()) {
    g.sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    const up = g.filter((e) => endOf(e) >= now);
    const pa = g.filter((e) => endOf(e) < now);
    if (g.length === 1) {
      (up.length ? upcoming : past).push(up.length ? g[0] : { ...g[0], past: true });
      continue;
    }
    const first = g[0];
    let slug = slugify([first.title, first.locality ?? first.venue_name ?? first.canton ?? ""].join(" ")) || first.slug;
    for (let i = 2; used.has(slug); i++) slug = `${slug.replace(/-\d+$/, "")}-${i}`;
    used.add(slug);
    const aliases = g.map((e) => e.slug);
    if (up.length) upcoming.push(merge(up, slug, aliases, false));
    else past.push(merge(pa, slug, aliases, true));
  }
  upcoming.sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  return { upcoming, past };
}
