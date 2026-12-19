import type { APIRoute } from "astro";
import { loadDayCamps, cantonsWithPage, IS_DEMO } from "../lib/data";
import { PATHS, DC_LANGS } from "../lib/site";
import { cantonPath } from "../../../src/lib/i18n";
import { GUIDES, guidePath } from "../lib/guides";

// Nur Seiten, die indexiert werden: Startseiten, Kantone mit genug Einträgen, «Über uns», Ratgeber.
export const GET: APIRoute = async ({ site }) => {
  const all = await loadDayCamps();
  const abs = (p: string) => new URL(p, site).href;
  const groups: Record<string, string>[] = [
    Object.fromEntries(DC_LANGS.map((l) => [l, PATHS[l].home])),
    Object.fromEntries(DC_LANGS.map((l) => [l, PATHS[l].about])),
    Object.fromEntries(DC_LANGS.map((l) => [l, PATHS[l].guides])),
    ...GUIDES.map((g) => Object.fromEntries(DC_LANGS.map((l) => [l, guidePath(l, g)]))),
  ];
  const codes = [...new Set(DC_LANGS.flatMap((l) => cantonsWithPage(all, l)))];
  for (const c of codes) groups.push(Object.fromEntries(DC_LANGS.filter((l) => cantonsWithPage(all, l).includes(c)).map((l) => [l, cantonPath(l, c)])));
  const urls = IS_DEMO ? [] : groups.flatMap((g) => Object.values(g).map((p) => `<url><loc>${abs(p)}</loc>${
    Object.keys(g).length > 1 ? Object.entries(g).map(([l, q]) => `<xhtml:link rel="alternate" hreflang="${l}-CH" href="${abs(q)}"/>`).join("") : ""}</url>`));
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join("")}</urlset>`;
  return new Response(body, { headers: { "Content-Type": "application/xml" } });
};
