import {leisurePath} from "../lib/leisure";
import {detail} from "../lib/premium";
import {availablePromos,promoPath} from "../lib/promotions";
import {stays} from "../lib/stays";
import {path as stayPath,kinds} from "../lib/stays";
import {cities,cityPath,monthlyPath} from "../lib/regions";
import {mapPath,west,westPath} from "../lib/atlas";
import {pages} from "../lib/insights";
import {plannerPath} from "../lib/planner";
import {collections,variants} from "../lib/collections";
import { brands,brandPath,brandName,brandOf,tagline,disclosure } from "../lib/brands";
import { localPages } from "../lib/local";
import { activityThemes, available, topicPath } from "../lib/topics";
import { pathFor, sessionPathFor } from "../lib/discover";
import { hasLang } from "../../../src/lib/i18n";
import { guides, guidePath } from "../lib/guides";
import type { APIRoute } from "astro";
import { inLang, loadDayCamps, cantonsWithPage, MIN_PER_PAGE, IS_DEMO } from "../lib/data";
import { PATHS, DC_LANGS } from "../lib/site";
import { cantonPath } from "../../../src/lib/i18n";

// Nur Seiten, die indexiert werden: Startseiten, Kantone mit genug Einträgen, «Über uns», Ratgeber, Camps mit Beschreibung.
export const GET: APIRoute = async ({ site }) => {
  const all = await loadDayCamps();
  const abs = (p: string) => new URL(p, site).href;
  const groups: Record<string, string>[] = [
    ...[null,...cities].map(c=>Object.fromEntries(DC_LANGS.map(l=>[l,leisurePath(l,c)]))),
    ...[...new Set(stays("de").map(s=>s.group))].map(g=>Object.fromEntries(DC_LANGS.map(l=>[l,detail(g,l)]))),
    ...availablePromos(all).map(i=>Object.fromEntries(DC_LANGS.map(l=>[l,promoPath(i,l)]))),
    ...kinds.map(k=>Object.fromEntries(DC_LANGS.map(l=>[l,stayPath(k,l)]))),
    ...cities.map(c=>Object.fromEntries(DC_LANGS.map(l=>[l,cityPath(l,c)]))),Object.fromEntries(DC_LANGS.map(l=>[l,monthlyPath(l)])),
    Object.fromEntries(DC_LANGS.map(l=>[l,mapPath(l)])),
    ...west.filter(([,title,code,town])=>!code||inLang(all,"fr").some(c=>c.canton===code&&(!town||c.locality===town))).map(([slug])=>({fr:westPath(slug)})),
    Object.fromEntries(DC_LANGS.map(l=>[l,plannerPath(l)])),
    Object.fromEntries(DC_LANGS.map((l) => [l, PATHS[l].home])),
    Object.fromEntries(DC_LANGS.map((l) => [l, PATHS[l].about])),
    ...(["blog","advisor","calendar","quiz"] as const).map(key=>({de:PATHS.de[key],fr:PATHS.fr[key],en:PATHS.en[key],it:PATHS.it[key]})),
  ];
  groups.push(...pages(all).values());
  const modified=new Map<string,string>();
  function mark(path:string,dates:typeof all){
    const time=Math.max(...dates.map(d=>Date.parse(d.updated_at||d.created_at||"")));
    if(Number.isFinite(time)&&time<=Date.now())modified.set(path,new Date(time).toISOString());
  }
  groups.push(variants(all));
  const collectionsById=new Map(DC_LANGS.flatMap(l=>collections(all,l).map(p=>[p.id,p] as const)));
  for(const p of collectionsById.values())groups.push(variants(all,p));
  for(const town of ["braunwald","liddes"]) if(all.some(c=>brandOf(c)==="frilingue"&&c.locality?.toLowerCase().includes(town))) groups.push(Object.fromEntries(DC_LANGS.map(l=>[l,brandPath("frilingue",l)+"/daycamp-"+town])));
  for(const b of brands) if(all.some(c=>brandOf(c)===b)) groups.push(Object.fromEntries(DC_LANGS.map(l=>[l,brandPath(b,l)])));
  const places = new Map<string,Record<string,string>>();
  for (const lang of DC_LANGS) for (const page of localPages(all,lang)) {
    const pair=places.get(page.id) ?? {};
    pair[lang]=page.path;
    places.set(page.id,pair);
  }
  groups.push(...places.values());
  const sets = DC_LANGS.map(l=>[l,available(all,l,MIN_PER_PAGE)] as const);
  for (const t of activityThemes) {
    const variants=sets.filter(([,list])=>list.includes(t));
    if (variants.length) groups.push(Object.fromEntries(variants.map(([l])=>[l,topicPath(t,l)])));
  }
  for (const g of guides) groups.push({de: guidePath(g,"de"), fr: guidePath(g,"fr"),en:guidePath(g,"en"),it:guidePath(g,"it")});
  for (const camp of all) {
    const langs = DC_LANGS.filter(l => hasLang(camp, l));
    for(const l of langs)mark(pathFor(camp,l),camp.dates??[camp]);
    groups.push(Object.fromEntries(langs.map(l => [l, pathFor(camp, l)])));
    if (camp.dates && camp.dates.length > 1) for (const session of camp.dates) {
      for(const l of DC_LANGS)mark(sessionPathFor(session,l),[session]);
      groups.push(Object.fromEntries(DC_LANGS.filter(l=>hasLang(session,l)).map(l=>[l,sessionPathFor(session,l)])));
    }
  }
  const codes = [...new Set(DC_LANGS.flatMap((l) => cantonsWithPage(all, l)))];
  for (const c of codes) groups.push(Object.fromEntries(DC_LANGS.filter((l) => cantonsWithPage(all, l).includes(c)).map((l) => [l, cantonPath(l, c)])));
  const urls = IS_DEMO ? [] : groups.flatMap((g) => Object.values(g).map((p) => `<url><loc>${abs(p)}</loc>${modified.has(p)?"<lastmod>"+modified.get(p)+"</lastmod>":""}${
    Object.keys(g).length > 1 ? Object.entries(g).map(([l, q]) => `<xhtml:link rel="alternate" hreflang="${l}-CH" href="${abs(q)}"/>`).join("") : ""}</url>`));
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join("")}</urlset>`;
  return new Response(body, { headers: { "Content-Type": "application/xml" } });
};
