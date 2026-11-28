// kinderagenda-own – eigene Angebote (Family Hostel, friLingue-Daycamps) in die Kinderagenda übernehmen.
//
// Liest public.festivals über die öffentliche REST-Schnittstelle mit dem anon-Key – genau so, wie family-hostel.ch
// die Termine selbst lädt. Nur lesen, nie in fremde Tabellen schreiben. Einträge sind als own_offer markiert,
// damit die Website sie sichtbar als eigenes Angebot kennzeichnet.
//
// Aufruf: POST mit Header x-cron-secret (Vault: kinderagenda_cron_secret)

import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import Anthropic from "npm:@anthropic-ai/sdk@1.14.0";

const MODEL = "claude-opus-5-5";
const BASE = "https://family-hostel.ch";
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b, null, 2), { status: s, headers: { "Content-Type": "application/json" } });

// Ort → Kanton/PLZ (nur die Häuser, die wir kennen)
const PLACES: Record<string, { canton: string; zip: string; locality: string }> = {
  braunwald: { canton: "GL", zip: "8784", locality: "Braunwald" },
  liddes: { canton: "VS", zip: "1945", locality: "Liddes" },
  "bourg-saint-pierre": { canton: "VS", zip: "1946", locality: "Bourg-Saint-Pierre" },
};
function zurichIso(date: string, time: string) {
  const tz = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Zurich", timeZoneName: "longOffset" })
    .formatToParts(new Date(`${date}T${time}:00Z`)).find((p) => p.type === "timeZoneName")?.value ?? "GMT+01:00";
  return `${date}T${time}:00${tz.replace("GMT", "") || "+00:00"}`;
}
const placeOf = (loc: string) => {
  const key = Object.keys(PLACES).find((k) => loc.toLowerCase().replace(/\s+/g, "-").includes(k));
  return key ? PLACES[key] : null;
};

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { db: { schema: "kinderagenda" } });
  const given = req.headers.get("x-cron-secret");
  const { data: secret } = await db.rpc("cron_secret");
  if (!given || !secret || given !== secret) return json({ error: "unauthorized" }, 401);
  // viele Claude-Aufrufe beim ersten Lauf → im Hintergrund (150-s-Limit der Verbindung)
  // @ts-ignore EdgeRuntime ist global
  EdgeRuntime.waitUntil(run(db).then((r) => console.log(JSON.stringify(r))).catch((e) => console.error(e)));
  return json({ started: true }, 202);
});

async function run(db: any) {

  // öffentlich lesen wie ein Besucher von family-hostel.ch
  const pub = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
  const { data: rows, error } = await pub.from("festivals")
    .select("id,slug,name,description,location,start_date,end_date,status,target_audience,price_display,canonical_url")
    .in("status", ["published", "upcoming", "active"]).gte("end_date", new Date().toISOString())
    .overlaps("target_audience", ["families", "single-parents", "daycamp"]).order("start_date");
  if (error) return { error: error.message };

  const { data: src } = await db.from("sources").select("id").eq("name", "Family Hostel (eigenes Angebot)").single();
  const { data: cats } = await db.from("categories").select("id,key");
  const catId = new Map((cats ?? []).map((c: any) => [c.key, c.id]));
  const report = { found: rows?.length ?? 0, inserted: 0, updated: 0, skipped: 0 };

  const { data: existing } = await db.from("events").select("id,dedupe_key,summary_de").like("dedupe_key", "own:festival:%");
  const byKey = new Map((existing ?? []).map((e: any) => [e.dedupe_key, e]));
  const claude = new Anthropic({ apiKey: Deno.env.get("ANTHROPIC_API_KEY")! });

  for (const f of rows ?? []) {
    const place = placeOf(f.location ?? "");
    if (!place) { report.skipped++; continue; }
    const isDaycamp = (f.target_audience ?? []).includes("daycamp");
    const key = `own:festival:${f.id}`;
    const row: Record<string, unknown> = {
      dedupe_key: key, source_id: src?.id, own_offer: true, status: "published",
      source_url: isDaycamp ? `${BASE}/daycamp` : (f.canonical_url ?? `${BASE}/chapters/${f.slug}`),
      registration_url: isDaycamp ? `${BASE}/daycamp` : (f.canonical_url ?? `${BASE}/chapters/${f.slug}`),
      title: f.name, lang: "de",
      starts_at: zurichIso(f.start_date.slice(0, 10), "00:00"), ends_at: zurichIso(f.end_date.slice(0, 10), "23:59"), all_day: true,
      venue_name: (f.location ?? "").split(",")[1]?.trim() || null, locality: place.locality, zip: place.zip, canton: place.canton,
      age_min: isDaycamp ? 6 : null, age_max: isDaycamp ? 17 : null, price_chf: null,
      price_note: !isDaycamp && f.price_display ? `ab CHF ${f.price_display} pro Person` : null,
      organizer_name: isDaycamp ? "friLingue / Family Hostel" : "Family Hostel", updated_at: new Date().toISOString(),
      themes_classified_at: new Date().toISOString(),
    };
    const prev = byKey.get(key);
    if (prev?.summary_de) { await db.from("events").update(row).eq("id", prev.id); report.updated++; continue; }

    // eigene Texte in vier Sprachen aus unserer eigenen Beschreibung
    const res = await claude.beta.messages.create({
      model: MODEL, max_tokens: 4000, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
      output_config: { effort: "low", format: { type: "json_schema", schema: { type: "object", additionalProperties: false,
        required: ["de", "fr", "it", "en"], properties: { de: { type: "string" }, fr: { type: "string" }, it: { type: "string" }, en: { type: "string" } } } } },
      system: `Write a two to three sentence listing text in German (Swiss spelling, "ss"), French, Italian and English for kinderagenda.ch.
Use only the facts given. Plain, friendly, no marketing superlatives, no exclamation marks, no year numbers.`,
      messages: [{ role: "user", content: JSON.stringify({ name: f.name, location: f.location, description: f.description, kind: isDaycamp ? "day camp for children 6-17" : "family stay with community" }) }],
    } as any);
    const text = JSON.parse((res.content.find((b: any) => b.type === "text") as any)?.text ?? "{}");
    const id = prev?.id ?? crypto.randomUUID();
    const full = { ...row, summary_de: text.de, summary_fr: text.fr, summary_it: text.it, summary_en: text.en };
    if (prev) { await db.from("events").update(full).eq("id", id); report.updated++; }
    else {
      const { error: e } = await db.from("events").insert({ ...full, id, slug: `${f.slug}`.slice(0, 80) });
      if (e) { console.error(e); report.skipped++; continue; }
      const themes = isDaycamp ? ["sprachcamp", "sport"] : ["ausflug", "natur"];
      const links = themes.map((k) => catId.get(k)).filter(Boolean).map((cid) => ({ event_id: id, category_id: cid }));
      if (links.length) await db.from("event_categories").upsert(links, { onConflict: "event_id,category_id", ignoreDuplicates: true });
      report.inserted++;
    }
  }
  if (src?.id) await db.from("sources").update({ last_fetched_at: new Date().toISOString(), last_event_count: report.found, last_error: null }).eq("id", src.id);
  return report;
}
