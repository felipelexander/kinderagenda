import type { APIRoute } from "astro";
import { loadData, placeHasPage, IS_DEMO, cantonsWithPage, localitiesWithPage } from "../lib/data";
import { homePath, placePath, eventPath, hasLang, cantonPath, localityPath } from "../lib/i18n";
import { LANGS, type Lang } from "../lib/types";
import { loadAttractions, attractionHasLang, attractionsPath, attractionPath } from "../lib/attractions";
import { loadHikes, hikeHasLang, hikesPath, hikesLocalityPath, hikePath } from "../lib/hikes";

// Eine Sitemap mit Sprachvarianten (xhtml:link) pro URL.
export const GET: APIRoute = async ({ site }) => {
  const { places, events } = await loadData();
  const abs = (p: string) => new URL(p, site).href;
  const groups: Partial<Record<Lang, string>>[] = [Object.fromEntries(LANGS.map((l) => [l, homePath(l)]))];
  for (const p of places) groups.push(Object.fromEntries(LANGS.filter((l) => placeHasPage(events, p.id, l)).map((l) => [l, placePath(l, p)])));
  const codes = [...new Set(LANGS.flatMap((l) => cantonsWithPage(events, l)))];
  for (const c of codes) {
    groups.push(Object.fromEntries(LANGS.filter((l) => cantonsWithPage(events, l).includes(c)).map((l) => [l, cantonPath(l, c)])));
    const locs = [...new Set(LANGS.flatMap((l) => localitiesWithPage(events, c, l)))];
    for (const loc of locs) groups.push(Object.fromEntries(LANGS.filter((l) => localitiesWithPage(events, c, l).includes(loc)).map((l) => [l, localityPath(l, c, loc)])));
  }
  const hikes = await loadHikes();
  if (hikes.length) {
    groups.push(Object.fromEntries(LANGS.map((l) => [l, hikesPath(l)])));
    for (const loc of new Set(hikes.map((h) => h.locality)))
      groups.push(Object.fromEntries(LANGS.filter((l) => hikes.some((h) => h.locality === loc && hikeHasLang(h, l))).map((l) => [l, hikesLocalityPath(l, loc)])));
    for (const h of hikes) groups.push(Object.fromEntries(LANGS.filter((l) => hikeHasLang(h, l)).map((l) => [l, hikePath(l, h)])));
  }
  const attrs = await loadAttractions();
  if (attrs.length) {
    groups.push(Object.fromEntries(LANGS.map((l) => [l, attractionsPath(l)])));
    for (const a of attrs) groups.push(Object.fromEntries(LANGS.filter((l) => attractionHasLang(a, l)).map((l) => [l, attractionPath(l, a)])));
  }
  for (const e of events) groups.push(Object.fromEntries(LANGS.filter((l) => hasLang(e, l)).map((l) => [l, eventPath(l, e)])));

  const body = IS_DEMO ? "" : groups.flatMap((g) => {
    const entries = Object.entries(g) as [Lang, string][];
    const alts = entries.length > 1 ? entries.map(([l, p]) => `<xhtml:link rel="alternate" hreflang="${l}-CH" href="${abs(p)}"/>`).join("") : "";
    return entries.map(([, p]) => `<url><loc>${abs(p)}</loc>${alts}</url>`);
  }).join("\n");

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}\n</urlset>\n`,
    { headers: { "Content-Type": "application/xml" } },
  );
};
