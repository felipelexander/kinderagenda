import type { EventItem, Lang } from "./types";
import { LANGS } from "./types";
import { slugify } from "./i18n";

// Dasselbe Event am selben Ort mit mehreren Terminen (Zirkus, Lesungen, Kurse) wird eine Seite.
// Vorher hatte jeder Termin seine eigene Seite: 18 Seiten «Circo Knie» konkurrierten in Google
// miteinander und verschwanden einzeln, sobald ihr Termin vorbei war.
// Die Seite heisst nach Titel und Ort (bleibt gleich, solange Termine kommen), die alten
// Termin-Adressen leiten dorthin weiter.
export type Occurrence = { starts_at: string; ends_at: string | null; all_day: boolean; source_url: string; registration_url: string | null };

const key = (e: EventItem) =>
  [e.title, e.venue_name ?? e.locality ?? "", e.canton ?? ""].map((s) => s.trim().toLowerCase()).join("|");

const same = <T,>(xs: T[]) => xs.every((x) => x === xs[0]);

export function groupSeries(events: EventItem[]): EventItem[] {
  const groups = new Map<string, EventItem[]>();
  for (const e of events) {
    const k = key(e);
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }
  const used = new Set(events.map((e) => e.slug));
  const out: EventItem[] = [];
  for (const g of groups.values()) {
    if (g.length < 2) { out.push(g[0]); continue; }
    g.sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    const first = g[0];
    let slug = slugify([first.title, first.locality ?? first.venue_name ?? first.canton ?? ""].join(" ")) || first.slug;
    for (let i = 2; used.has(slug); i++) slug = `${slug.replace(/-\d+$/, "")}-${i}`;
    used.add(slug);
    const merged: EventItem = {
      ...first,
      slug,
      dates: g.map((e) => ({ starts_at: e.starts_at, ends_at: e.ends_at, all_day: e.all_day, source_url: e.source_url, registration_url: e.registration_url })),
      aliases: g.map((e) => e.slug),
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
    out.push(merged);
  }
  return out.sort((a, b) => a.starts_at.localeCompare(b.starts_at));
}
