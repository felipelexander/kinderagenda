import { eventIndexable } from "../lib/indexing";
import type { APIRoute } from "astro";
import { loadStories, storiesPath, storyPath } from "../lib/stories";
import { loadData, placeHasPage, IS_DEMO, cantonsWithPage, localitiesWithPage } from "../lib/data";
import { homePath, placePath, eventPath, hasLang, cantonPath, localityPath } from "../lib/i18n";
import { LANGS, type Lang } from "../lib/types";
import { loadAttractions, attractionHasLang, attractionsPath, attractionPath } from "../lib/attractions";
import { mapPath } from "../lib/map";
import { THEMES, themeItems, themePath } from "../lib/themes";
import { loadHikes, hikeHasLang, hikesPath, hikesLocalityPath, hikePath } from "../lib/hikes";
import { STAY_REGIONS, stayRegionPath, inRegion } from "../lib/stays";
import { loadOsm, OUT_KINDS, TEEN_KINDS, outPath, type OutKey } from "../lib/outdoor";
import { familyPassPath } from "../lib/familypass";
import { SPECIALS, specialPath, isCamp, isTeenEvent, isTeenAttraction, hasBirthday } from "../lib/special";
import { ALL_CANTONS } from "../lib/i18n";

// Eine Sitemap mit Sprachvarianten (xhtml:link) pro URL.
export const GET: APIRoute = async ({ site }) => {
  const { places, events } = await loadData();
  const abs = (p: string) => new URL(p, site).href;
  const groups: Partial<Record<Lang, string>>[] = [Object.fromEntries(LANGS.map((l) => [l, homePath(l)]))];
  for (const p of places) groups.push(Object.fromEntries(LANGS.filter((l) => placeHasPage(events, p.id, l)).map((l) => [l, placePath(l, p)])));
  const hikes = await loadHikes();
  const attrs = await loadAttractions();
  // Kantonsseite zählt auch mit Ausflugszielen/Wanderungen (gleiche Regel wie RegionPage)
  const rich = (l: Lang) => [...new Set([...attrs.filter((a) => attractionHasLang(a, l)), ...hikes.filter((h) => hikeHasLang(h, l))].map((x) => x.canton))]
    .filter((c) => attrs.filter((a) => a.canton === c && attractionHasLang(a, l)).length + hikes.filter((h) => h.canton === c && hikeHasLang(h, l)).length >= 3);
  const cantonOk = (l: Lang) => new Set([...cantonsWithPage(events, l), ...rich(l)]);
  const codes = [...new Set(LANGS.flatMap((l) => [...cantonOk(l)]))];
  for (const c of codes) {
    groups.push(Object.fromEntries(LANGS.filter((l) => cantonOk(l).has(c)).map((l) => [l, cantonPath(l, c)])));
    const locs = [...new Set(LANGS.flatMap((l) => localitiesWithPage(events, c, l)))];
    for (const loc of locs) groups.push(Object.fromEntries(LANGS.filter((l) => localitiesWithPage(events, c, l).includes(loc)).map((l) => [l, localityPath(l, c, loc)])));
  }
  if (hikes.length) {
    groups.push(Object.fromEntries(LANGS.map((l) => [l, hikesPath(l)])));
    for (const loc of new Set(hikes.map((h) => h.locality)))
      groups.push(Object.fromEntries(LANGS.filter((l) => hikes.some((h) => h.locality === loc && hikeHasLang(h, l))).map((l) => [l, hikesLocalityPath(l, loc)])));
    for (const h of hikes) groups.push(Object.fromEntries(LANGS.filter((l) => hikeHasLang(h, l)).map((l) => [l, hikePath(l, h)])));
  }
  if (attrs.length) {
    groups.push(Object.fromEntries(LANGS.map((l) => [l, attractionsPath(l)])));
    groups.push(Object.fromEntries(LANGS.map((l) => [l, mapPath(l)])));
    for (const a of attrs) groups.push(Object.fromEntries(LANGS.filter((l) => attractionHasLang(a, l)).map((l) => [l, attractionPath(l, a)])));
  }
  for (const k of THEMES) {
    const ok = LANGS.filter((l) => {
      const it = themeItems(k, l, { events: events.filter((e) => hasLang(e, l)), hikes: hikes.filter((h) => hikeHasLang(h, l)), attractions: attrs.filter((a) => attractionHasLang(a, l)) });
      return it.events.length + it.hikes.length + it.attractions.length >= 3;
    });
    if (ok.length) groups.push(Object.fromEntries(ok.map((l) => [l, themePath(l, k)])));
  }
  // Draussen spielen (OSM): Übersicht und Kantone mit mindestens 3 Orten (gleiche Regel wie OutdoorPage)
  const osm = await loadOsm();
  for (const k of ["play", "swim"] as OutKey[]) {
    const mine = osm.filter((p) => OUT_KINDS[k].includes(p.kind));
    if (mine.length < 3) continue;
    groups.push(Object.fromEntries(LANGS.map((l) => [l, outPath(l, k)])));
    for (const c of ALL_CANTONS) if (mine.filter((p) => p.canton === c).length >= 3) groups.push(Object.fromEntries(LANGS.map((l) => [l, outPath(l, k, c)])));
  }
  // Kindergeburtstag, Ferienlager, Teenager: nur mit mindestens 3 Einträgen (sonst noindex)
  const teenSpots = osm.filter((p) => TEEN_KINDS.includes(p.kind)).length;
  for (const k of SPECIALS) {
    const ok = LANGS.filter((l) => {
      const ev = events.filter((e) => hasLang(e, l)), at = attrs.filter((a) => attractionHasLang(a, l));
      const n = k === "birthday" ? at.filter(hasBirthday).length
        : k === "camps" ? ev.filter((e) => isCamp(e, l) && !e.own_offer).length
        : ev.filter(isTeenEvent).length + at.filter((a) => isTeenAttraction(a, l)).length + teenSpots;
      return n >= 3;
    });
    if (ok.length) groups.push(Object.fromEntries(ok.map((l) => [l, specialPath(l, k)])));
  }
  groups.push(Object.fromEntries(LANGS.map((l) => [l, familyPassPath(l)])));
  // Regionsseiten um unsere Häuser: nur mit mindestens 3 Einträgen (sonst noindex)
  for (const r of STAY_REGIONS) {
    const ok = LANGS.filter((l) => attrs.filter((a) => attractionHasLang(a, l) && inRegion(r, a)).length + hikes.filter((h) => hikeHasLang(h, l) && inRegion(r, h)).length >= 3);
    if (ok.length) groups.push(Object.fromEntries(ok.map((l) => [l, stayRegionPath(l, r)])));
  }
  const stories = await loadStories();
  for (const l of LANGS) if (stories.some((x) => x.lang === l)) groups.push({ [l]: storiesPath(l) });
  for (const x of stories) groups.push({ [x.lang]: storyPath(x) });
  // Termine nur, wenn indexierbar (src/lib/indexing.ts)
  for (const e of events) groups.push(Object.fromEntries(LANGS.filter((l) => eventIndexable(e, l)).map((l) => [l, eventPath(l, e)])));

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
