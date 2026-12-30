// kinderagenda-extract – liest Termine aus normalen Webseiten (Agenden, Museen) mit Claude.
//
// Ablauf pro Quelle (sources.kind = 'webpage', active):
// 1. Übersichtsseite laden; Claude wählt die Links zu einzelnen Angeboten für Kinder (max. maxPages).
//    Gibt es keine Einzelseiten, wird die Übersichtsseite selbst ausgewertet.
// 2. Jede Seite laden; Claude liest Titel, Datum, Ort, Alter, Preis, schreibt eigene Texte in vier Sprachen,
//    ordnet Themen zu und gibt einen wörtlichen Beleg (evidence) mit dem Datum aus der Seite zurück.
// 3. Prüfung ohne Claude: Beleg steht wörtlich auf der Seite, Datum liegt in der Zukunft, Angebot für Kinder.
//    Bestanden → veröffentlicht; sonst → status 'review' mit Grund. Unbekannte Werte bleiben NULL.
//
// Sparen: Jede geladene Seite bekommt einen Fingerabdruck (kinderagenda.page_seen). Unveränderte Seiten werden
// nicht nochmals an Claude geschickt; bei unveränderter Übersicht wird die letzte Link-Auswahl wiederverwendet.
// Mit force: true wird alles neu gelesen.
//
// Aufruf: POST mit Header x-cron-secret, Body { dryRun?, source?: "<url>", maxPages?: number, force?: boolean }

import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import { makeAI, BudgetExceeded, OutputTruncated } from "../_shared/ai.ts";
import { ageRange, dateSupport, decodeEntities, endOrNull, findSame, splitText } from "../_shared/extractText.ts";

const UA = "kinderagenda.ch-bot/0.1 (+https://kinderagenda.ch)";
const NO_EVIDENCE = "Datum nicht wörtlich auf der Seite belegt";
const THEMES = ["sport", "workshop", "natur", "technik", "kochen", "musik", "theater", "museum", "ausflug", "markt", "sprachcamp"];
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b, null, 2), { status: s, headers: { "Content-Type": "application/json" } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// HTML → lesbarer Text, Links als "Text [url]"
function pageText(html: string, base: string): string {
  let h = html.replace(/<(script|style|noscript|svg|header|footer|nav)\b[\s\S]*?<\/\1>/gi, " ");
  h = h.replace(/<a\b[^>]*href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_m, href, inner) => {
    let url = href; try { url = new URL(href, base).href; } catch { /* keep */ }
    return ` ${inner} [${url}] `;
  });
  h = h.replace(/<(br|p|div|li|h\d|tr|section|article)\b[^>]*>/gi, "\n").replace(/<[^>]+>/g, " ");
  h = decodeEntities(h);
  return h.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n").slice(0, 60000);
}

// Seite laden: höchstens 25 s, bei Netzfehler, 429 oder 5xx ein zweiter Versuch nach einer Pause (Retry-After, max. 30 s).
async function load(url: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    let wait = 8000;
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(25000) });
      if (attempt > 0 || (res.status !== 429 && res.status < 500)) return res;
      const after = Number(res.headers.get("retry-after"));
      if (after > 30) return res; // die Seite will länger Ruhe: nächster Wochenlauf
      if (after > 0) wait = after * 1000;
      await res.body?.cancel();
    } catch (e) { if (attempt > 0) throw e; }
    await sleep(wait);
  }
}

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

function slugify(s: string) {
  return s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").normalize("NFKD")
    .replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/g, "");
}
async function hash(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
async function shortHash(s: string) {
  const b = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].slice(0, 3).map((x) => x.toString(16).padStart(2, "0")).join("");
}
function zurichIso(date: string, time: string) {
  const t = time.length === 5 ? `${time}:00` : time;
  const tz = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Zurich", timeZoneName: "longOffset" })
    .formatToParts(new Date(`${date}T${t}Z`)).find((p) => p.type === "timeZoneName")?.value ?? "GMT+01:00";
  return `${date}T${t}${tz.replace("GMT", "") || "+00:00"}`;
}

const LINKS_SCHEMA = { type: "object", additionalProperties: false, required: ["urls"],
  properties: { urls: { type: "array", items: { type: "string" } } } };

const N = (t: string) => ({ anyOf: [{ type: t }, { type: "null" }] });
const EVENTS_SCHEMA = { type: "object", additionalProperties: false, required: ["events"], properties: { events: { type: "array", items: {
  type: "object", additionalProperties: false,
  required: ["title", "start_date", "start_time", "end_date", "end_time", "venue", "address", "zip", "locality", "canton",
    "age_min", "age_max", "price_chf", "price_note", "registration_url", "organizer", "for_children", "evidence", "summary_de", "summary_fr", "summary_it", "summary_en", "themes",
    "camp_kind", "day_start", "day_end", "half_day", "lunch_included"],
  properties: {
    title: { type: "string" }, start_date: { type: "string" }, start_time: N("string"), end_date: N("string"), end_time: N("string"),
    venue: N("string"), address: N("string"), zip: N("string"), locality: N("string"), canton: N("string"),
    age_min: N("integer"), age_max: N("integer"), price_chf: N("number"), price_note: N("string"),
    registration_url: N("string"), organizer: N("string"), for_children: { type: "boolean" }, evidence: { type: "string" },
    summary_de: { type: "string" }, summary_fr: { type: "string" }, summary_it: { type: "string" }, summary_en: { type: "string" },
    themes: { type: "array", items: { type: "string", enum: THEMES } },
    // Ferienangebote (daycamp.ch, Migration 0026). Ohne null-Typen: die API erlaubt höchstens 16 Felder mit anyOf.
    // "none"/"unknown"/"" = nicht angegeben.
    camp_kind: { type: "string", enum: ["day", "overnight", "family", "none"] },
    day_start: { type: "string" }, day_end: { type: "string" },
    half_day: { type: "string", enum: ["yes", "no", "unknown"] },
    lunch_included: { type: "string", enum: ["yes", "no", "unknown"] },
  } } } } };

const PICK_SYSTEM = `You help build kinderagenda.ch, a calendar of activities for children (0-16) in Switzerland.
You get the text of an agenda or overview page; links appear as "text [url]". Return the URLs of pages that each describe
one dated activity, event, course or workshop suitable for children or families. Skip permanent exhibitions without a date,
pages for adults only, navigation and general pages. Return absolute URLs exactly as given, at most the requested number.
If the page lists complete events itself and has no such detail pages, return an empty list.`;

const EXTRACT_SYSTEM = (today: string) => `You extract dated activities for children (0-16) from a web page for kinderagenda.ch (Switzerland). Today is ${today}.
Rules:
- Only facts that are on the page. Unknown values are null; never guess prices, ages, times or places. A price of 0 only if the page says it is free.
- One item per date. Skip activities without a specific date, permanent exhibitions and past dates. Use ISO dates (YYYY-MM-DD) and 24h times (HH:MM).
- canton: two-letter Swiss canton code only if certain from the address, else null.
- for_children: true only if the activity is meant for children or families (not adults only).
- evidence: copy one continuous passage (max 200 characters) exactly as written on the page that contains this activity's start day and month,
  with the weekday and year if they stand next to it. Never join separate passages and never add a year the page does not show there.
- summary_*: two to three sentences in German (Swiss spelling, "ss" not "ß"), French, Italian and English, in your own words,
  no copying of distinctive phrases, no marketing tone, no exclamation marks, no year numbers, and no prices, ages or times that are not
  exactly as stated on the page (they are shown separately).
- themes: one to three from the list that clearly fit.
- Holiday camps and holiday care: one item per camp week (start_date = first day, end_date = last day).
  camp_kind: "day" = day camp without overnight stay (children are brought in the morning and picked up in the evening,
  e.g. Tagescamp, Day Camp, Ferienbetreuung, Ferienhort, camp de jour, centre aéré), "overnight" = camp with overnight stays,
  "family" = parents take part or stay too. "none" for anything that is not a camp or when the page does not say.
  day_start/day_end: daily care hours (HH:MM) if stated, else "". half_day: "yes" only if half days can be booked, else "no" or "unknown".
  lunch_included: "yes" if lunch is included, "no" if children must bring their own lunch, "unknown" if not stated.`;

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
  const ai = makeAI(db, "extract");
  if (!ai) return { error: "kein API-Schlüssel" };
  const force = !!params.force;
  const seen = async (url: string) => (await db.from("page_seen").select("hash,links").eq("url", url).maybeSingle()).data;
  const remember = async (url: string, hash: string, links?: string[]) => {
    if (!params.dryRun) await db.from("page_seen").upsert({ url, hash, links: links ?? null, seen_at: new Date().toISOString() }, { onConflict: "url" });
  };
  // Lange Terminlisten sprengen die Antwortlänge: dann die Seite in zwei Hälften lesen (höchstens zweimal geteilt).
  const readEvents = async (url: string, text: string, today: string, depth = 0): Promise<any[]> => {
    try {
      const out: any = await ai.json({ tier: "write", system: EXTRACT_SYSTEM(today), user: `URL: ${url}\n\n${text}`, schema: EVENTS_SCHEMA, maxTokens: 16000 });
      return out?.events ?? [];
    } catch (e) {
      const halves = e instanceof OutputTruncated && depth < 2 ? splitText(text) : null;
      if (!halves) throw e;
      return [...await readEvents(url, halves[0], today, depth + 1), ...await readEvents(url, halves[1], today, depth + 1)];
    }
  };
  const maxPages = Number(params.maxPages ?? 12);
  const today = new Date().toISOString().slice(0, 10);
  let q = db.from("sources").select("id,name,url,region,languages,trusted").eq("active", true).eq("kind", "webpage");
  if (params.source) q = q.eq("url", params.source);
  const { data: sources } = await q;
  const { data: cats } = await db.from("categories").select("id,key");
  const catId = new Map((cats ?? []).map((c: any) => [c.key, c.id]));
  const report: any[] = [];

  for (const src of sources ?? []) {
    const r: any = { source: src.name, pages: 0, unchanged: 0, found: 0, published: 0, review: 0, skipped: 0, updated: 0 };
    const problems: string[] = []; // einzelne Seiten oder Termine; die übrigen werden trotzdem gelesen
    try {
      if (!(await robotsAllows(src.url))) throw new Error("robots.txt verbietet den Abruf");
      const res = await load(src.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const overview = pageText(await res.text(), res.url);
      const overviewHash = await hash(overview);
      const prevOverview = force ? null : await seen(res.url);
      let picked: string[];
      if (prevOverview?.hash === overviewHash && Array.isArray(prevOverview.links)) picked = prevOverview.links; // Übersicht unverändert
      else picked = (await ai.json<{ urls: string[] }>({ tier: "light", system: PICK_SYSTEM, user: `Maximum ${maxPages} URLs.\n\n${overview}`, schema: LINKS_SCHEMA, maxTokens: 4000 }))?.urls ?? [];
      const host = new URL(res.url).host;
      const urls: string[] = [...new Set<string>(picked.filter((u: string) => { try { const x = new URL(u); return x.host === host && !/\.(pdf|docx?|xlsx?|ics|jpe?g|png)$/i.test(x.pathname); } catch { return false; } }))].slice(0, maxPages);
      await remember(res.url, overviewHash, urls);
      const pages: { url: string; text: string; key: string; overview?: boolean }[] = [];
      for (const u of urls) {
        if (!(await robotsAllows(u))) continue;
        await sleep(1500); // höflich zur Quelle
        try {
          const p = await load(u);
          if (p.ok) pages.push({ url: p.url, text: pageText(await p.text(), p.url), key: p.url });
          else problems.push(`${u}: HTTP ${p.status}`);
        } catch (e) { problems.push(`${u}: ${(e as Error).message}`); }
      }
      // Die Übersicht zuletzt lesen: Viele Anbieter führen ihre Daten nur dort. Eigener Schlüssel, weil ihr Eintrag oben nur die Links merkt.
      if (!pages.some((p) => p.url === res.url)) pages.push({ url: res.url, text: overview, key: `${res.url}#termine`, overview: true });
      r.pages = pages.length;

      for (const page of pages) {
        const pageHash = await hash(page.text);
        if (!force && (await seen(page.key))?.hash === pageHash) { r.unchanged++; continue; } // nichts Neues
        let events: any[];
        try { events = await readEvents(page.url, page.text, today); }
        catch (e) {
          if (e instanceof BudgetExceeded) throw e;
          problems.push(`${page.url}: ${(e as Error).message}`); continue;
        }
        let failed = false;
        const touched = new Set<string>();
        for (const ev of events) {
          r.found++;
          if (!/^\d{4}-\d{2}-\d{2}$/.test(ev.start_date) || (ev.end_date ?? ev.start_date) < today) { r.skipped++; continue; }
          const reasons: string[] = [];
          if (!ev.for_children) reasons.push("nicht klar für Kinder");
          const support = dateSupport(ev.evidence, ev.start_date, page.text);
          if (support === "none") reasons.push(NO_EVIDENCE);
          const startTime = /^\d{2}:\d{2}$/.test(ev.start_time ?? "") ? ev.start_time : null;
          const endTime = /^\d{2}:\d{2}$/.test(ev.end_time ?? "") ? ev.end_time : null;
          const endDate = /^\d{4}-\d{2}-\d{2}$/.test(ev.end_date ?? "") ? ev.end_date : null;
          // gleicher Termin kann auf mehreren Seiten derselben Quelle stehen → Schlüssel aus Quelle, Titel, Start
          const dedupe_key = `web:${src.id}:${slugify(String(ev.title))}#${ev.start_date}T${startTime ?? "00:00"}`;
          const age = ageRange(ev.age_min, ev.age_max);
          const startsAt = zurichIso(ev.start_date, startTime ?? "00:00");
          const row: Record<string, unknown> = {
            dedupe_key, source_id: src.id, source_url: page.url,
            registration_url: ev.registration_url?.startsWith("http") && page.text.includes(ev.registration_url) ? ev.registration_url : page.url, // nur Links, die auf der Seite stehen
            title: String(ev.title).trim(), lang: (src.languages?.[0] ?? "de"),
            starts_at: startsAt,
            ends_at: endOrNull(startsAt, endDate || endTime ? zurichIso(endDate ?? ev.start_date, endTime ?? "23:59") : null),
            all_day: !startTime,
            venue_name: ev.venue, address: ev.address, zip: ev.zip, locality: ev.locality,
            canton: /^[A-Z]{2}$/.test(ev.canton ?? "") ? ev.canton : (/^[A-Z]{2}$/.test(src.region ?? "") ? src.region : null),
            age_min: age.min, age_max: age.max,
            price_chf: typeof ev.price_chf === "number" && ev.price_chf >= 0 ? ev.price_chf : null, price_note: ev.price_note,
            organizer_name: ev.organizer, summary_de: ev.summary_de, summary_fr: ev.summary_fr, summary_it: ev.summary_it, summary_en: ev.summary_en,
            camp_kind: ["day", "overnight", "family"].includes(ev.camp_kind) ? ev.camp_kind : null,
            day_start: /^\d{2}:\d{2}$/.test(ev.day_start ?? "") ? ev.day_start : null,
            day_end: /^\d{2}:\d{2}$/.test(ev.day_end ?? "") ? ev.day_end : null,
            half_day: ev.half_day === "yes" ? true : ev.half_day === "no" ? false : null,
            lunch_included: ev.lunch_included === "yes" ? true : ev.lunch_included === "no" ? false : null,
            extracted_at: new Date().toISOString(), updated_at: new Date().toISOString(), themes_classified_at: new Date().toISOString(),
          };
          if (params.dryRun) { r.sample ??= []; if (r.sample.length < 40) r.sample.push({ ...row, reasons, evidence: ev.evidence, support }); continue; }
          let { data: prev } = await db.from("events").select("id,status,review_reason,all_day,source_url").eq("dedupe_key", dedupe_key).maybeSingle();
          if (!prev) {
            const { data: sameDay } = await db.from("events").select("id,title,starts_at,all_day,venue_name,locality,source_url,status,review_reason")
              .eq("source_id", src.id).gte("starts_at", zurichIso(ev.start_date, "00:00")).lte("starts_at", zurichIso(ev.start_date, "23:59"));
            prev = findSame(row as any, sameDay ?? [], touched);
          }
          if (prev) touched.add(prev.id);
          // Die Übersicht weiss weniger als die Detailseite, und ein Termin ohne Uhrzeit weniger als einer mit: nichts überschreiben.
          if (prev && prev.source_url !== page.url && (page.overview || (row.all_day && !prev.all_day))) { r.skipped++; continue; }
          if (prev) {
            const upd = { ...row }; for (const k of ["summary_de", "summary_fr", "summary_it", "summary_en", "dedupe_key", "title", "source_url"]) delete upd[k];
            // Wartete der Termin nur wegen des Zitats und ist das Datum samt Jahr jetzt belegt, geht er online. Andere Gründe und Ablehnungen bleiben.
            if (!reasons.length && support === "strong" && prev.status === "review" && prev.review_reason === NO_EVIDENCE) { upd.status = "published"; upd.review_reason = null; r.published++; }
            const { error } = await db.from("events").update(upd).eq("id", prev.id);
            if (error) { failed = true; problems.push(`${row.title}: ${error.message}`); } else r.updated++;
            continue;
          }
          const id = crypto.randomUUID();
          touched.add(id);
          const status = reasons.length ? "review" : "published";
          const { error } = await db.from("events").insert({ ...row, id, status, review_reason: reasons.join("; ") || null,
            slug: `${slugify(row.title as string)}-${ev.start_date}-${await shortHash(dedupe_key)}` });
          if (error) { failed = true; problems.push(`${row.title}: ${error.message}`); continue; }
          const links = (ev.themes ?? []).map((k: string) => catId.get(k)).filter(Boolean).map((cid: string) => ({ event_id: id, category_id: cid }));
          if (links.length) await db.from("event_categories").upsert(links, { onConflict: "event_id,category_id", ignoreDuplicates: true });
          status === "published" ? r.published++ : r.review++;
        }
        if (!failed) await remember(page.key, pageHash);
      }
      if (!params.dryRun) await db.from("sources").update({ last_fetched_at: new Date().toISOString(), last_event_count: r.found, last_error: problems.length ? problems.join(" | ").slice(0, 500) : null, robots_checked_at: new Date().toISOString() }).eq("id", src.id);
    } catch (e) {
      r.error = String((e as Error).message ?? e);
      if (e instanceof BudgetExceeded) { report.push(r); break; }
      if (!params.dryRun) await db.from("sources").update({ last_fetched_at: new Date().toISOString(), last_error: r.error }).eq("id", src.id);
    }
    report.push(r);
  }
  return { dryRun: !!params.dryRun, report };
}
