// kinderagenda-hikecheck – prüft Kinderwanderungen (hikes, status 'review') auf der offiziellen Seite.
//
// Wie kinderagenda-attractions: robots.txt respektieren, Seite + bis zu 2 Unterseiten laden, Claude liest Fakten
// mit wörtlichem Zitat; ohne Claude geprüft: Zitat steht auf der Seite, Zahl steht im Zitat. Veröffentlicht nur,
// wenn Länge oder Gehzeit belegt ist, der Weg für Kinder, Jugendliche oder Familien machbar ist (auch längere Tageswanderungen,
// nicht alpin; Philipp 11.12.2026) und mind. 2 Höhepunkte belegt sind.
//
// Aufruf: POST mit Header x-cron-secret, Body { limit?: number, slug?: string, canton?: string, tier?: "light"|"write", dryRun?: boolean }
// dryRun: prüft die genannten slugs (auch schon veröffentlichte), schreibt nichts und gibt das Ergebnis ins Log – zum Modellvergleich.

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
// ohne null-Typen (die API erlaubt nur wenige anyOf): "nicht angegeben" = leeres Zitat
const FACT = (t: string) => ({ type: "object", additionalProperties: false, required: ["value", "quote"], properties: { value: { type: t }, quote: { type: "string" } } });
const HL = { type: "object", additionalProperties: false, required: ["de", "fr", "it", "en", "quote"],
  properties: { de: { type: "string" }, fr: { type: "string" }, it: { type: "string" }, en: { type: "string" }, quote: { type: "string" } } };
const EXTRACT = { type: "object", additionalProperties: false,
  required: ["is_this_trail", "for_families", "open", "start_point", "end_point", "is_loop", "transport_stop", "distance_km", "ascent_m", "descent_m", "duration_min", "min_age", "stroller_ok", "season", "highlights", "summary_de", "summary_fr", "summary_it", "summary_en"],
  properties: {
    is_this_trail: { type: "boolean" }, for_families: { type: "boolean" }, open: { type: "boolean" },
    start_point: FACT("string"), end_point: FACT("string"), is_loop: FACT("boolean"), transport_stop: FACT("string"),
    distance_km: FACT("number"), ascent_m: FACT("integer"), descent_m: FACT("integer"), duration_min: FACT("integer"),
    min_age: FACT("integer"), stroller_ok: FACT("boolean"), season: FACT("string"),
    highlights: { type: "array", items: HL },
    summary_de: { type: "string" }, summary_fr: { type: "string" }, summary_it: { type: "string" }, summary_en: { type: "string" },
  } };

const PICK_SYSTEM = `You help check a family hike / themed trail in Switzerland for familymap.ch. You get the text of an official page; links appear as "text [url]".
Return up to 2 URLs on the same website that describe THIS trail in more detail (route details, length, walking time, stations, directions). Return absolute URLs exactly as given, or an empty list.`;

const EXTRACT_SYSTEM = `You check a hike or themed trail for familymap.ch, a website for families with children in Switzerland, using only the official pages provided.
Rules:
- is_this_trail: true only if the pages clearly describe the named trail. for_families: true if children, teenagers or families can do it: any ordinary marked hiking or winter trail counts, also long day hikes (yellow hiking trails and white-red-white mountain trails, T1–T3). false only for alpine or technical routes (blue-white, T4 or harder, via ferrata, glacier, climbing) or if the pages say it is for experienced hikers only. open: false only if the pages say the trail was permanently closed, removed or discontinued. A seasonal closure (e.g. closed in winter, open June to October) is NOT closed: set open true and put the season into "season".
- Every fact needs "quote": a short passage (max 160 characters) copied EXACTLY from the pages that proves it. If not stated, set quote to "" (empty) and value to 0, "" or false. Never estimate or convert from a map.
  - distance_km: route length in km. ascent_m / descent_m: metres of ascent/descent. duration_min: walking time in minutes (e.g. "1 h 30" = 90).
  - min_age only if an age is stated. stroller_ok only if prams/pushchairs (Kinderwagen, poussette, passeggino) are mentioned.
  - season: short German text, e.g. "Juni bis Oktober", only if stated. transport_stop: nearest public transport stop if stated.
  - start_point / end_point: as named on the page. is_loop: true if the page says it is a loop (Rundweg, boucle, giro ad anello).
- highlights: 2 to 6 things children or teenagers enjoy (stations, animals, playground, fire pit, water …), short phrases (max 8 words) in German (Swiss spelling, "ss"), French, Italian and English, each with an exact quote.
- summary_*: two to three sentences for families in your own words, German (Swiss spelling), French, Italian, English. Only facts from the pages. No numbers at all (length, time, metres, ages are shown separately as verified facts), no prices, no judgements like easy/short/doable, no superlatives, no exclamation marks.`;

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { db: { schema: "kinderagenda" } });
  const given = req.headers.get("x-cron-secret");
  const { data: secret } = await db.rpc("cron_secret");
  if (!given || !secret || given !== secret) return json({ error: "unauthorized" }, 401);
  const params = req.method === "POST" ? await req.json().catch(() => ({})) : {};
  // @ts-ignore EdgeRuntime ist global
  EdgeRuntime.waitUntil(run(db, params).then((r) => console.log(JSON.stringify(r))).catch((e) => console.error(e)));
  return json({ started: true }, 202);
});

async function run(db: any, params: any) {
  const ai = makeAI(db, "hikecheck");
  if (!ai) return { error: "kein API-Schlüssel" };
  let q = db.from("hikes").select("id,slug,name,locality,canton,source_urls");
  if (params.dryRun) q = q.in("slug", params.slugs ?? [params.slug]);
  else { q = q.eq("status", "review").is("evidence", null); if (params.slug) q = q.eq("slug", params.slug); }
  if (params.canton) q = q.eq("canton", params.canton);
  const { data: list } = await q.order("slug").limit(params.limit ?? 5);
  const report: any[] = [];
  for (const h of list ?? []) {
    try { const r = await checkOne(db, ai, h, params); report.push(r); if (params.dryRun) console.log("DRY " + JSON.stringify(r)); }
    catch (e) {
      report.push({ slug: h.slug, result: "error", reason: String(e).slice(0, 200) });
      if (e instanceof BudgetExceeded) break;
    }
  }
  return report;
}

// Zahl muss im Zitat vorkommen (7.2 ↔ „7,2 km“)
const numIn = (quote: string | null, v: number | null) => {
  if (quote == null || v == null) return false;
  const q = quote.replace(/[’']/g, "").replace(/(\d),(\d)/g, "$1.$2");
  return q.includes(String(v)) || q.includes(String(v).replace(/\.0$/, ""));
};

async function checkOne(db: any, ai: NonNullable<ReturnType<typeof makeAI>>, h: any, params: any = {}) {
  const at = new Date().toISOString();
  let dry: any = null;
  const mark = (patch: any) => params.dryRun ? (dry = patch, Promise.resolve()) : db.from("hikes").update({ ...patch, updated_at: at }).eq("id", h.id);
  const tier = params.tier === "write" ? "write" : "light"; // Haiku reicht (Test 2.12.: gleiche Zahlen wie Sonnet, 1/20 der Kosten); Zahlen prüft ohnehin der Code
  const url = h.source_urls?.[0];
  if (!url) { await mark({ evidence: { checked_at: at, result: "no_url" } }); return { slug: h.slug, result: "no_url" }; }
  if (!(await robotsAllows(url))) { await mark({ evidence: { checked_at: at, result: "robots" } }); return { slug: h.slug, result: "robots" }; }
  const home = await get(url);
  if (!home.ok) { await mark({ evidence: { checked_at: at, result: "blocked", status: home.status } }); return { slug: h.slug, result: "blocked", status: home.status }; }
  const origin = new URL(home.url).hostname.replace(/^www\./, "");
  const picked = (await ai.json<{ urls: string[] }>({ tier: "light", system: PICK_SYSTEM, user: `Trail: ${h.name}, ${h.locality} (${h.canton})\nPage ${home.url}:\n${home.text.slice(0, 40000)}`, schema: PICK, maxTokens: 1500 })) ?? { urls: [] };
  const pages = [home];
  for (const u of (picked.urls ?? []).slice(0, 2)) {
    try { if (new URL(u).hostname.replace(/^www\./, "") !== origin) continue; } catch { continue; }
    if (!(await robotsAllows(u))) continue;
    const p = await get(u); if (p.ok) pages.push(p);
  }
  const corpus = pages.map((p) => `=== ${p.url}\n${p.text.slice(0, 30000)}`).join("\n\n");
  const x: any = await ai.json({ tier, system: EXTRACT_SYSTEM, user: `Trail: ${h.name}, ${h.locality} (${h.canton})\n\n${corpus}`, schema: EXTRACT, maxTokens: 8000 });
  if (!x) { await mark({ evidence: { checked_at: at, result: "review", reasons: ["Claude hat abgelehnt"] } }); return { slug: h.slug, result: "refused" }; }

  const all = pages.map((p) => p.text).join("\n");
  const ok = (f: any) => f && f.value != null && found(all, f.quote);
  const numOk = (f: any) => ok(f) && numIn(f.quote, f.value);
  // Gehzeit steht oft nur als "1:50 h" da – kurzes Zitat zulassen, wenn es auf der Seite steht und genau dem Wert entspricht
  const hm = (q: string) => { const m = /^\s*(\d{1,2})[:.](\d{2})\s*h\s*$/i.exec(q ?? ""); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
  const onPage = (q: string) => !!q && q.length >= 4 && norm(all).includes(norm(q));
  const kmOk = (f: any) => numOk(f) || (onPage(f?.quote) && /^\s*[\d.,]+\s*km\s*$/i.test(f.quote) && numIn(f.quote, f.value));
  const durOk = (f: any) => ok(f) || (!!f?.quote && f.quote.length >= 4 && norm(all).includes(norm(f.quote)) && hm(f.quote) === f.value);
  const ev: Record<string, unknown> = { checked_at: at, pages: pages.map((p) => p.url) };
  for (const k of ["distance_km", "ascent_m", "descent_m", "duration_min", "min_age", "stroller_ok", "season", "start_point", "end_point", "transport_stop"]) {
    if (x[k]?.quote) ev[k] = { quote: x[k].quote, verified: ok(x[k]) };
  }
  const hls = (x.highlights ?? []).filter((t: any) => found(all, t.quote)).slice(0, 6);
  const distance = kmOk(x.distance_km) && x.distance_km.value > 0 && x.distance_km.value < 40 ? x.distance_km.value : null;
  const duration = durOk(x.duration_min) && x.duration_min.value >= 10 && x.duration_min.value <= 600 ? x.duration_min.value : null;
  const reasons: string[] = [];
  if (!x.is_this_trail) reasons.push("Seite beschreibt den Weg nicht eindeutig");
  if (!x.for_families) reasons.push("nicht für Familien");
  if (!x.open) reasons.push("geschlossen");
  if (distance == null && duration == null) reasons.push("weder Länge noch Gehzeit belegt");
  if (hls.length < 2) reasons.push("zu wenige belegte Höhepunkte");
  ev.result = reasons.length ? "review" : "published"; ev.reasons = reasons; ev.highlights = hls.map((t: any) => t.quote);

  await mark({
    distance_km: distance, duration_min: duration,
    ascent_m: numOk(x.ascent_m) ? x.ascent_m.value : null, descent_m: numOk(x.descent_m) ? x.descent_m.value : null,
    min_age: numOk(x.min_age) ? x.min_age.value : null, stroller_ok: ok(x.stroller_ok) ? x.stroller_ok.value : null,
    season: ok(x.season) ? x.season.value : null,
    start_point: ok(x.start_point) ? x.start_point.value : null,
    end_point: ok(x.is_loop) && x.is_loop.value ? "Rundweg" : ok(x.end_point) ? x.end_point.value : null,
    transport_stop: ok(x.transport_stop) ? x.transport_stop.value : null,
    highlights: hls.map((t: any) => t.de), highlights_fr: hls.map((t: any) => t.fr), highlights_it: hls.map((t: any) => t.it), highlights_en: hls.map((t: any) => t.en),
    summary_de: x.summary_de, summary_fr: x.summary_fr, summary_it: x.summary_it, summary_en: x.summary_en,
    source_urls: pages.map((p) => p.url), evidence: ev,
    status: reasons.length ? "review" : "published", verified_at: reasons.length ? null : at,
  });
  if (params.dryRun && dry) { const { evidence: _e, source_urls: _s, ...rest } = dry; return { slug: h.slug, tier, result: ev.result, reasons, ...rest }; }
  return { slug: h.slug, result: ev.result, reasons };
}
