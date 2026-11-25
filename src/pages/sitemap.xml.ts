import type { APIRoute } from "astro";
import { loadData, placeHasPage, IS_DEMO } from "../lib/data";
import { homePath, placePath, eventPath, hasLang } from "../lib/i18n";
import type { Lang } from "../lib/types";

// Eine Sitemap mit Sprachvarianten (xhtml:link) pro URL.
export const GET: APIRoute = async ({ site }) => {
  const { places, events } = await loadData();
  const abs = (p: string) => new URL(p, site).href;
  const groups: Partial<Record<Lang, string>>[] = [{ de: homePath("de"), fr: homePath("fr") }];
  for (const p of places) groups.push(Object.fromEntries((["de", "fr"] as Lang[]).filter((l) => placeHasPage(events, p.id, l)).map((l) => [l, placePath(l, p)])));
  for (const e of events) groups.push(Object.fromEntries((["de", "fr"] as Lang[]).filter((l) => hasLang(e, l)).map((l) => [l, eventPath(l, e)])));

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
