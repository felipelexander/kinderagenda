// kinderagenda-birthdaycheck – Kindergeburtstag bei Ausflugszielen (11.12.2026, Philipp: „Mach alle 1 bis 5“).
//
// Pro Ziel (veröffentlicht, mit Website): offizielle Website laden, Claude wählt bis zu 2 Unterseiten zu Geburtstagen,
// liest Angebot, Preis, Anmeldepflicht und was dazugehört – jeweils mit wörtlichem Zitat.
// Ohne Claude geprüft: das Zitat steht auf der Seite, jede Zahl des Preises steht im Zitat. Sonst wird die Angabe verworfen.
// Ergebnis in attractions.birthday_info (jsonb), Zeitpunkt in birthday_checked_at. Kein Angebot auf der Seite = auch eine Antwort.
//
// Aufruf: POST mit Header x-cron-secret, Body { limit?: number, slug?: string, force?: boolean, dryRun?: boolean, staleDays?: number }.
// Zuerst nie geprüfte Ziele, dann (staleDays, Standard 180) die am längsten nicht geprüften.
// Zeitplan: pg_cron kinderagenda-birthdaycheck, täglich 15 Ziele (Migration 0024).

import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import { makeAI, BudgetExceeded } from "../_shared/ai.ts";

const UA = "FamilyMapBot/1.0 (+https://familymap.ch)";
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b, null, 2), { status: s, headers: { "Content-Type": "application/json" } });

function pageText(html: string, base: string): string {
  let h = html.replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, " ");
  h = h.replace(/<a\b[^>]*href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_m, href, inner) => {
    let url = href; try { url = new URL(href, base).href; } catch { /* keep */ }
    return ` ${inner} [${url}] `;
  });
  h = h.replace(/<(br|p|div|li|h\d|tr|section|article|dd|dt)\b[^>]*>/gi, "\n").replace(/<[^>]+>/g, " ");
  h = h.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&rsquo;|&lsquo;/g, "'")
    .replace(/&agrave;/g, "à").replace(/&egrave;/g, "è").replace(/&eacute;/g, "é").replace(/&ograve;/g, "ò").replace(/&ugrave;/g, "ù")
    .replace(/&auml;/g, "ä").replace(/&ouml;/g, "ö").replace(/&uuml;/g, "ü").replace(/&hellip;/g, "…").replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .replace(/&[a-z]+;/g, " ");
  return h.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n");
}
const norm = (s: string) => s.toLowerCase().replace(/\[[^\]]*\]/g, " ").replace(/[’‘`´]/g, "'").replace(/[“”«»„]/g, '"').replace(/[–—]/g, "-").replace(/\s+/g, " ").trim();
const found = (hay: string, quote: string | null | undefined) => !!quote && quote.length >= 8 && norm(hay).includes(norm(quote));

// sehr einfacher robots.txt-Check für "User-agent: *" und unseren Bot
async function robotsAllows(url: string): Promise<boolean> {
  try {
    const u = new URL(url);
    const r = await fetch(`${u.origin}/robots.txt`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(10000) });
    if (!r.ok) return true;
    const lines = (await r.text()).split(/\r?\n/).map((l) => l.replace(/#.*/, "").trim()).filter(Boolean);
    // RFC 9309: aufeinanderfolgende User-agent-Zeilen bilden eine Gruppe; * und $ in Mustern
    let applies = false, inUA = false; const dis: string[] = []; const allow: string[] = [];
    for (const l of lines) {
      const [k, ...rest] = l.split(":"); const v = rest.join(":").trim(); const key = k.trim().toLowerCase();
      if (key === "user-agent") { const m = v === "*" || /kinderagenda|familymap/i.test(v); applies = inUA ? applies || m : m; inUA = true; continue; }
      inUA = false;
      if (applies && key === "disallow" && v) dis.push(v);
      else if (applies && key === "allow" && v) allow.push(v);
    }
    const p = (u.pathname || "/") + u.search;
    const rx = (pat: string) => new RegExp("^" + pat.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\?\$$/, "$"));
    const longest = (arr: string[]) => Math.max(-1, ...arr.filter((x) => { try { return rx(x.startsWith("/") || x.startsWith("*") ? x : "/" + x).test(p); } catch { return false; } }).map((x) => x.length));
    return longest(allow) >= longest(dis);
  } catch { return true; }
}

async function get(url: string): Promise<{ ok: boolean; status: number; url: string; text: string }> {
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "de-CH,de;q=0.9,fr;q=0.8,it;q=0.7,en;q=0.6" }, redirect: "follow", signal: AbortSignal.timeout(20000) });
    const html = r.ok ? await r.text() : "";
    const text = pageText(html, r.url || url);
    const blocked = /making sure you're not a bot|anubis|cf-challenge|just a moment|captcha/i.test(text.slice(0, 2000));
    return { ok: r.ok && !blocked && text.length > 300, status: blocked ? 403 : r.status, url: r.url || url, text };
  } catch (e) { return { ok: false, status: 0, url, text: String(e).slice(0, 200) }; }
}

const PICK = { type: "object", additionalProperties: false, required: ["urls"], properties: { urls: { type: "array", items: { type: "string" } } } };
const B = { type: "object", additionalProperties: false, required: ["value", "quote"], properties: { value: { type: "boolean" }, quote: { type: "string" } } };
const S = { type: "object", additionalProperties: false, required: ["value", "quote"], properties: { value: { type: "string" }, quote: { type: "string" } } };
const EXTRACT = { type: "object", additionalProperties: false,
  required: ["is_this_place", "offer", "price", "booking_required", "program_de", "program_fr", "program_quote"],
  properties: { is_this_place: { type: "boolean" }, offer: B, price: S, booking_required: B,
    program_de: { type: "string" }, program_fr: { type: "string" }, program_quote: { type: "string" } } };

const PICK_SYSTEM = `You help check whether a Swiss attraction offers CHILDREN'S BIRTHDAY PARTIES. You get the text of its official homepage; links appear as "text [url]".
Return up to 2 URLs on the same website most likely to describe birthday parties: pages named like Kindergeburtstag, Geburtstag, Geburtstagsfest, Kinderfest, anniversaire, fête d'anniversaire, compleanno, festa di compleanno, birthday, Events für Kinder. If there is none, return the prices or groups page. Return absolute URLs exactly as given. Never pick shop checkout, job or press pages.`;

const EXTRACT_SYSTEM = `You check what a Swiss attraction offers for CHILDREN'S BIRTHDAY PARTIES, using only the official pages provided.
Every fact needs "quote": a short passage (max 160 characters) copied EXACTLY as written on the pages that proves it. If the pages do not state it, set value to false or "" and quote to "". Never infer, never guess.
- is_this_place: true only if the pages are the official site of the named attraction.
- offer: true only if the pages explicitly offer children's birthday parties / Kindergeburtstag / anniversaire d'enfant / compleanno (a package, a room to celebrate, or a guided birthday programme). Adult events, weddings or company events do not count.
- price: the birthday price exactly as written (e.g. "CHF 25.– pro Kind", "ab CHF 290.– für 10 Kinder"), only if a birthday price is stated.
- booking_required: true only if the pages say birthdays must be booked / reserved in advance.
- program_de / program_fr: one short sentence (max 25 words) describing what the birthday includes (e.g. guided tour, workshop, room, snack) in German (Swiss spelling, "ss") and French, in your own words, no numbers. program_quote: an exact quote that proves EVERYTHING the sentence says – mention only what that one quote states. Empty strings if the pages say nothing about the content.`;

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { db: { schema: "kinderagenda" } });
  const given = req.headers.get("x-cron-secret");
  const { data: secret } = await db.rpc("cron_secret");
  if (!given || !secret || given !== secret) return json({ error: "unauthorized" }, 401);
  const params = req.method === "POST" ? await req.json().catch(() => ({})) : {};
  if (params.dryRun) return json(await run(db, params));
  // @ts-ignore EdgeRuntime ist global
  EdgeRuntime.waitUntil(run(db, params).then((r) => console.log(JSON.stringify(r))).catch((e) => console.error(e)));
  return json({ started: true }, 202);
});

async function run(db: any, params: any) {
  const ai = makeAI(db, "birthdaycheck");
  if (!ai) return { error: "kein API-Schlüssel" };
  const staleDays = typeof params.staleDays === "number" ? params.staleDays : 180;
  let q = db.from("attractions").select("id,slug,name,locality,canton,website,birthday_checked_at")
    .eq("status", "published").not("website", "is", null).order("birthday_checked_at", { ascending: true, nullsFirst: true });
  if (params.slug) q = q.eq("slug", params.slug);
  else if (!params.force) q = q.or(`birthday_checked_at.is.null,birthday_checked_at.lt.${new Date(Date.now() - staleDays * 86_400_000).toISOString()}`);
  const { data: list } = await q.limit(params.limit ?? 15);
  const report: any[] = [];
  for (const a of list ?? []) {
    try { report.push(await checkOne(db, ai, a, !!params.dryRun)); }
    catch (e) {
      report.push({ slug: a.slug, result: "error", reason: String(e).slice(0, 200) });
      if (e instanceof BudgetExceeded) break;
    }
  }
  return report;
}

const nums = (s: string) => s.match(/\d+(?:[.,]\d+)?/g) ?? [];

async function checkOne(db: any, ai: NonNullable<ReturnType<typeof makeAI>>, a: any, dryRun: boolean) {
  const at = new Date().toISOString();
  const save = async (info: any) => {
    if (dryRun) console.log("DRY", a.slug, JSON.stringify(info));
    else await db.from("attractions").update({ birthday_info: info, birthday_checked_at: at }).eq("id", a.id);
  };
  if (!(await robotsAllows(a.website))) { await save({ result: "robots" }); return { slug: a.slug, result: "robots" }; }
  const home = await get(a.website);
  if (!home.ok) { await save({ result: "blocked", status: home.status }); return { slug: a.slug, result: "blocked" }; }
  const origin = new URL(home.url).hostname.replace(/^www\./, "");
  const picked = (await ai.json<{ urls: string[] }>({ tier: "light", system: PICK_SYSTEM, user: `Attraction: ${a.name}, ${a.locality} (${a.canton})\nHomepage ${home.url}:\n${home.text.slice(0, 40000)}`, schema: PICK, maxTokens: 1500 })) ?? { urls: [] };
  const pages = [home];
  for (const u of (picked.urls ?? []).slice(0, 2)) {
    try { if (new URL(u).hostname.replace(/^www\./, "") !== origin) continue; } catch { continue; }
    if (u === home.url || !(await robotsAllows(u))) continue;
    const p = await get(u);
    if (p.ok) pages.push(p);
  }
  const corpus = pages.map((p) => `=== ${p.url}\n${p.text.slice(0, 30000)}`).join("\n\n");
  const x: any = await ai.json({ tier: "light", system: EXTRACT_SYSTEM, user: `Attraction: ${a.name}, ${a.locality} (${a.canton})\n\n${corpus}`, schema: EXTRACT, maxTokens: 2000 });
  if (!x) { await save({ result: "refused" }); return { slug: a.slug, result: "refused" }; }
  const text = pages.map((p) => p.text).join("\n");
  const ok = (q: string) => found(text, q);
  const srcOf = (q: string) => pages.find((p) => found(p.text, q))?.url ?? null;

  const info: Record<string, unknown> = { result: "checked", pages: pages.map((p) => p.url) };
  if (!x.is_this_place) { info.result = "not_this_place"; await save(info); return { slug: a.slug, result: "not_this_place" }; }
  // Ohne belegtes Angebot zählen auch Preis und Programm nicht – sonst würde ein Gruppentarif zum Geburtstagspreis.
  if (x.offer?.value && ok(x.offer.quote)) {
    info.offer = true; info.offer_quote = x.offer.quote; info.source = srcOf(x.offer.quote);
    const price = String(x.price?.value ?? "").trim();
    if (price && ok(x.price.quote) && nums(price).length > 0 && nums(price).every((n) => x.price.quote.includes(n))) {
      info.price = price; info.price_quote = x.price.quote;
    }
    if (x.booking_required?.value && ok(x.booking_required.quote)) { info.booking_required = true; info.booking_quote = x.booking_required.quote; }
    if (x.program_de && x.program_fr && ok(x.program_quote) && !/\d/.test(x.program_de + x.program_fr)) {
      info.program_de = x.program_de; info.program_fr = x.program_fr; info.program_quote = x.program_quote;
    }
  }
  await save(info);
  return { slug: a.slug, result: "checked", offer: !!info.offer, price: !!info.price, program: !!info.program_de };
}
