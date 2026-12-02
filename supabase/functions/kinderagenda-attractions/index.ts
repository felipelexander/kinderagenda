// kinderagenda-attractions – prüft Ausflugsziele (status 'review') auf ihrer offiziellen Website.
//
// Pro Ziel:
// 1. robots.txt respektieren; Startseite laden. Gesperrt (403, Bot-Schutz) → bleibt 'review' mit Grund.
// 2. Claude wählt bis zu 3 Unterseiten (Familien/Kinder, Besuch/Anreise, Barrierefreiheit).
// 3. Claude liest nur Fakten, die auf den Seiten stehen, und gibt zu jeder Angabe ein wörtliches Zitat zurück.
// 4. Prüfung ohne Claude: Jedes Zitat muss wörtlich in den geladenen Seiten stehen, sonst wird die Angabe verworfen.
//    Veröffentlicht nur, wenn das Ziel in Betrieb ist, für Kinder passt und mindestens zwei belegte Höhepunkte hat.
// Preise und Öffnungszeiten werden nie gespeichert.
//
// Ohne slug/canton: zuerst neue Ziele, dann veröffentlichte, die älter als ein Jahr geprüft sind,
// dann Websites, die vor über 30 Tagen nicht erreichbar waren. Täglich wenige (Cron), damit die Kosten verteilt sind.
//
// Aufruf: POST mit Header x-cron-secret, Body { limit?: number, canton?: string, slug?: string, dryRun?: boolean }

import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import { makeAI, BudgetExceeded } from "../_shared/ai.ts";

const UA = "kinderagenda.ch-bot/0.1 (+https://kinderagenda.ch)";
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

const N = (t: string) => ({ anyOf: [{ type: t }, { type: "null" }] });
const PICK = { type: "object", additionalProperties: false, required: ["urls"], properties: { urls: { type: "array", items: { type: "string" } } } };
const FACT = (t: string) => ({ type: "object", additionalProperties: false, required: ["value", "quote"], properties: { value: N(t), quote: N("string") } });
const HL = { type: "object", additionalProperties: false, required: ["de", "fr", "it", "en", "quote"],
  properties: { de: { type: "string" }, fr: { type: "string" }, it: { type: "string" }, en: { type: "string" }, quote: { type: "string" } } };
const EXTRACT = { type: "object", additionalProperties: false,
  required: ["is_this_place", "operating", "closed_note", "for_children", "address", "age_min", "age_max", "rain_ok", "stroller_ok", "duration_hint", "highlights", "summary_de", "summary_fr", "summary_it", "summary_en"],
  properties: {
    is_this_place: { type: "boolean" }, operating: { type: "boolean" }, closed_note: N("string"), for_children: { type: "boolean" },
    address: FACT("string"), age_min: FACT("integer"), age_max: FACT("integer"), rain_ok: FACT("boolean"), stroller_ok: FACT("boolean"), duration_hint: FACT("string"),
    highlights: { type: "array", items: HL },
    summary_de: { type: "string" }, summary_fr: { type: "string" }, summary_it: { type: "string" }, summary_en: { type: "string" },
  } };

const PICK_SYSTEM = `You help check a Swiss attraction for kinderagenda.ch (a family website). You get the text of its official homepage; links appear as "text [url]".
Return up to 3 URLs on the same website that are most useful for families: a page for families/children/schools, a page about the visit (what there is to see/do, directions/address), and accessibility (pushchair). Return absolute URLs exactly as given. Never pick shop, ticket checkout, job or press pages.`;

const EXTRACT_SYSTEM = `You check an attraction for kinderagenda.ch, a website for families with children (0-16) in Switzerland, using only the official website pages provided.
Rules:
- is_this_place: true only if the pages are the official site of the named attraction.
- operating: false if the pages say it is permanently closed or closed for a long renovation; closed_note explains (seasonal closing is still operating=true, mention the season in closed_note).
- for_children: true if the attraction is suitable for and of interest to children or families.
- Every fact must come with "quote": a short passage (max 160 characters) copied EXACTLY as written on the pages that proves it. If the pages do not state it, value and quote are null. Never infer.
  - age_min/age_max: only if the pages state an age (e.g. "ab 6 Jahren").
  - rain_ok: true only if the pages say the attraction is (mostly) indoors or recommended in bad weather; false only if they say it is outdoors.
  - stroller_ok: only if the pages mention prams/pushchairs (Kinderwagen, poussette, passeggino).
  - duration_hint: only if the pages state a visit duration; write it short in German (e.g. "2 bis 3 Stunden").
  - address: street address and town if on the pages.
- highlights: 3 to 6 things children especially enjoy there, each a short phrase (max 8 words) in German (Swiss spelling, "ss"), French, Italian and English, with an exact quote from the pages proving it.
- summary_*: two to three sentences for families in your own words, in German (Swiss spelling), French, Italian and English. Facts only from the pages, no numbers at all (no lengths, ages, prices, opening hours, years), no judgements, no superlatives, no exclamation marks.`;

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
  const ai = makeAI(db, "attractions");
  if (!ai) return { error: "kein API-Schlüssel" };
  const limit = params.limit ?? 5;
  const cols = "id,slug,name,kind,locality,canton,website";
  let list: any[] = [];
  if (params.slug) {
    ({ data: list } = await db.from("attractions").select(cols).eq("slug", params.slug));
  } else {
    let q = db.from("attractions").select(cols).eq("status", "review").is("evidence", null).not("website", "is", null);
    if (params.canton) q = q.eq("canton", params.canton);
    const { data: fresh } = await q.order("slug").limit(limit);
    list = fresh ?? [];
    if (!params.canton && list.length < limit) {
      const yearAgo = new Date(Date.now() - 365 * 864e5).toISOString();
      const { data: old } = await db.from("attractions").select(cols).eq("status", "published").lt("verified_at", yearAgo).order("verified_at").limit(limit - list.length);
      list.push(...(old ?? []));
    }
    if (!params.canton && list.length < limit) {
      const monthAgo = new Date(Date.now() - 30 * 864e5).toISOString();
      const { data: retry } = await db.from("attractions").select(cols).eq("status", "review").eq("evidence->>result", "blocked").lt("evidence->>checked_at", monthAgo).limit(limit - list.length);
      list.push(...(retry ?? []));
    }
  }
  const report: any[] = [];
  for (const a of list) {
    try { report.push(await checkOne(db, ai, a, !!params.dryRun)); }
    catch (e) {
      report.push({ slug: a.slug, result: "error", reason: String(e).slice(0, 200) });
      if (e instanceof BudgetExceeded) break; // Budget weg: sauber aufhören
    }
  }
  return report;
}

async function checkOne(db: any, ai: NonNullable<ReturnType<typeof makeAI>>, a: any, dryRun: boolean) {
  const mark = async (patch: any) => { if (!dryRun) await db.from("attractions").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", a.id); };
  const at = new Date().toISOString();
  if (!(await robotsAllows(a.website))) {
    await mark({ evidence: { checked_at: at, result: "robots", reason: "robots.txt verbietet den Abruf" } });
    return { slug: a.slug, result: "robots" };
  }
  const home = await get(a.website);
  if (!home.ok) {
    await mark({ evidence: { checked_at: at, result: "blocked", status: home.status, reason: "Website nicht abrufbar oder Bot-Schutz" } });
    return { slug: a.slug, result: "blocked", status: home.status };
  }
  const origin = new URL(home.url).hostname.replace(/^www\./, "");
  const picked = (await ai.json<{ urls: string[] }>({ tier: "light", system: PICK_SYSTEM, user: `Attraction: ${a.name}, ${a.locality} (${a.canton})\nHomepage ${home.url}:\n${home.text.slice(0, 40000)}`, schema: PICK, maxTokens: 2000 })) ?? { urls: [] };
  const pages = [home];
  for (const u of (picked.urls ?? []).slice(0, 3)) {
    try { if (new URL(u).hostname.replace(/^www\./, "") !== origin) continue; } catch { continue; }
    if (!(await robotsAllows(u))) continue;
    const p = await get(u);
    if (p.ok) pages.push(p);
  }
  const corpus = pages.map((p) => `=== ${p.url}\n${p.text.slice(0, 30000)}`).join("\n\n");
  const x: any = await ai.json({ tier: "write", system: EXTRACT_SYSTEM, user: `Attraction: ${a.name}, ${a.locality} (${a.canton}), type ${a.kind}\n\n${corpus}`, schema: EXTRACT, maxTokens: 8000 });
  if (!x) { await mark({ evidence: { checked_at: at, result: "review", reasons: ["Claude hat abgelehnt"] } }); return { slug: a.slug, result: "refused" }; }

  const all = pages.map((p) => p.text).join("\n");
  const keep = (f: any) => (f && f.value != null && found(all, f.quote) ? f.value : null);
  const ev: Record<string, unknown> = { checked_at: at, pages: pages.map((p) => p.url) };
  for (const k of ["address", "age_min", "age_max", "rain_ok", "stroller_ok", "duration_hint"]) {
    if (x[k]?.value != null) ev[k] = { quote: x[k].quote, verified: found(all, x[k].quote) };
  }
  const hls = (x.highlights ?? []).filter((h: any) => found(all, h.quote)).slice(0, 6);
  ev.highlights = hls.map((h: any) => h.quote);
  ev.dropped_highlights = (x.highlights ?? []).length - hls.length;

  const reasons: string[] = [];
  if (!x.is_this_place) reasons.push("Seite gehört nicht eindeutig zum Ziel");
  if (!x.operating) reasons.push(`geschlossen: ${x.closed_note ?? "laut Website"}`);
  if (!x.for_children) reasons.push("nicht für Kinder");
  if (hls.length < 2) reasons.push("zu wenige belegte Höhepunkte");
  if (!x.summary_de || !x.summary_fr || !x.summary_it || !x.summary_en) reasons.push("Text fehlt");
  ev.result = reasons.length ? "review" : "published"; ev.reasons = reasons; if (x.closed_note) ev.closed_note = x.closed_note;

  const ageMin = keep(x.age_min), ageMax = keep(x.age_max);
  await mark({
    address: keep(x.address), age_min: ageMin, age_max: ageMax != null && ageMin != null && ageMax < ageMin ? null : ageMax,
    rain_ok: keep(x.rain_ok), stroller_ok: keep(x.stroller_ok), duration_hint: keep(x.duration_hint),
    highlights: hls.map((h: any) => h.de), highlights_fr: hls.map((h: any) => h.fr), highlights_it: hls.map((h: any) => h.it), highlights_en: hls.map((h: any) => h.en),
    summary_de: x.summary_de, summary_fr: x.summary_fr, summary_it: x.summary_it, summary_en: x.summary_en,
    source_urls: pages.map((p) => p.url), website: home.url, evidence: ev,
    status: reasons.length ? "review" : "published", verified_at: reasons.length ? null : at,
  });
  return { slug: a.slug, result: ev.result, reasons, highlights: hls.length };
}
