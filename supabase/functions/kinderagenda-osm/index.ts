// kinderagenda-osm – Spielplätze, Feuerstellen, Bäder, Skateparks und Pumptracks aus OpenStreetMap (11.12.2026).
//
// Daten: OpenStreetMap über die Overpass-API, Lizenz ODbL – jede Seite, die sie zeigt, nennt «© OpenStreetMap-Mitwirkende».
// Keine KI, keine Kosten. Gemeinde pro Punkt von swisstopo (Gemeindegrenzen, frei nutzbar).
//
// Aufruf: POST mit Header x-cron-secret
//   { action: "load", cantons?: ["ZH", …], dryRun?: true }  lädt pro Kanton aus Overpass und schreibt osm_places
//      ohne cantons: 3 Kantone pro Tag im Wechsel (pg_cron kinderagenda-osm-load täglich)
//   { action: "locate", limit?: 1500 }                       trägt fehlende Gemeinden nach
// Beide laufen im Hintergrund (Antwort 202), das Ergebnis steht im Funktions-Log.
//
// Regeln: nichts Privates (access=private/no/customers), keine privaten Schwimmbecken. Was OSM nicht sagt, bleibt leer.

import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import { classify } from "../_shared/osmClassify.ts";

const CANTONS = ["AG","AI","AR","BE","BL","BS","FR","GE","GL","GR","JU","LU","NE","NW","OW","SG","SH","SO","SZ","TG","TI","UR","VD","VS","ZG","ZH"];
// overpass-api.de sperrt die Adressen von Supabase dauerhaft (11.12.2026) – nicht umgehen. Der Schweizer Server der
// Swiss OSM Association deckt genau die Schweiz ab; overpass.kumi.systems als Ersatz.
const OVERPASS = ["https://overpass.osm.ch/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
const UA = "familymap.ch/1.0 (+https://familymap.ch; Kinder-Ausflüge Schweiz)";
const KEEP = ["access","fee","covered","wheelchair","website","contact:website","opening_hours","operator","surface","min_age","max_age","indoor","drinking_water","toilets","capacity"];
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b, null, 2), { status: s, headers: { "Content-Type": "application/json" } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const query = (canton: string) => `[out:json][timeout:240];
area["ISO3166-2"="CH-${canton}"]["admin_level"="4"]->.a;
(
  nwr["leisure"="playground"](area.a);
  nwr["leisure"="firepit"](area.a);
  nwr["amenity"="bbq"](area.a);
  nwr["leisure"="swimming_area"](area.a);
  nwr["amenity"="public_bath"](area.a);
  nwr["leisure"="water_park"](area.a);
  nwr["leisure"="sports_centre"]["sport"~"swimming"](area.a);
  nwr["leisure"="swimming_pool"]["name"]["access"~"^(yes|public|permissive)$"](area.a);
  nwr["sport"~"skateboard|bmx|pump_?track"](area.a);
  nwr["name"~"[Pp]ump ?track"](area.a);
);
out center tags;`;

async function overpass(q: string) {
  let last = "";
  for (let i = 0; i < 4; i++) {
    const url = OVERPASS[i % OVERPASS.length];
    try {
      const r = await fetch(`${url}?data=${encodeURIComponent(q)}`, { headers: { "User-Agent": UA, "Accept": "application/json" }, signal: AbortSignal.timeout(200000) });
      const body = await r.text();
      if (r.ok) {
        let j: any = null; try { j = JSON.parse(body); } catch { /* kein JSON */ }
        // Overpass meldet Fehler (Zeitlimit, Speicher) als JSON mit «remark» oder als HTML – dann nochmals versuchen
        if (Array.isArray(j?.elements) && !/runtime error/i.test(j?.remark ?? "")) return j.elements as any[];
        last = `${url} ohne Daten: ${(j?.remark ?? body.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")).slice(0, 400)}`;
      } else last = `HTTP ${r.status}: ${body.slice(0, 120)}`;
    } catch (e) { last = String(e); }
    console.warn(`Overpass Versuch ${i + 1}: ${last}`);
    await sleep(10000 * (i + 1));
  }
  throw new Error(`Overpass: ${last}`);
}

async function load(db: any, p: any) {
  const started = new Date().toISOString();
  // Ohne Angabe: pro Tag 3 Kantone (Edge-Funktionen haben ein Zeitlimit), jeder Kanton alle 9 Tage
  const slot = Math.floor(Date.now() / 86_400_000) % 9;
  const cantons: string[] = (p.cantons ?? CANTONS.filter((_, i) => i % 9 === slot)).filter((c: string) => CANTONS.includes(c));
  const report: Record<string, any> = {};
  for (const c of cantons) {
    try {
      const els = await overpass(query(c));
      const rows = new Map<string, any>();
      const counts: Record<string, number> = {};
      for (const e of els) {
        const t = e.tags ?? {};
        const kind = classify(t);
        const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
        if (!kind || lat == null || lon == null) continue;
        const tags = Object.fromEntries(KEEP.filter((k) => t[k] != null).map((k) => [k, String(t[k]).slice(0, 200)]));
        rows.set(`${e.type}/${e.id}`, { id: `${e.type}/${e.id}`, kind, name: t.name?.slice(0, 160) ?? null, lat, lon, canton: c, tags, seen_at: started, active: true });
        counts[kind] = (counts[kind] ?? 0) + 1;
      }
      report[c] = counts;
      if (!p.dryRun) {
        const list = [...rows.values()];
        for (let i = 0; i < list.length; i += 500) {
          const { error } = await db.from("osm_places").upsert(list.slice(i, i + 500), { onConflict: "id", ignoreDuplicates: false });
          if (error) throw new Error(error.message);
        }
        // Was in diesem Kanton nicht mehr vorkam, ist aus OSM verschwunden → inaktiv (nicht gelöscht).
        // Nur bei einer brauchbaren Antwort – eine leere Antwort würde sonst den ganzen Kanton ausblenden.
        if (list.length > 0) {
          const { count } = await db.from("osm_places").update({ active: false }, { count: "exact" }).eq("canton", c).lt("seen_at", started).eq("active", true);
          counts.deactivated = count ?? 0;
        }
      }
    } catch (e) { report[c] = { error: String(e).slice(0, 300) }; }
    await sleep(5000); // höflich zur Overpass-API
  }
  return report;
}

async function municipality(lat: number, lon: number): Promise<string | null> {
  const u = `https://api3.geo.admin.ch/rest/services/api/MapServer/identify?geometryType=esriGeometryPoint&geometry=${lon},${lat}&sr=4326&layers=all:ch.swisstopo.swissboundaries3d-gemeinde-flaeche.fill&tolerance=0&returnGeometry=false&lang=de`;
  const r = await fetch(u, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`swisstopo ${r.status}`);
  const d = await r.json();
  return d.results?.[0]?.attributes?.gemname ?? d.results?.[0]?.attributes?.label ?? null;
}

async function locate(db: any, p: any) {
  const { data } = await db.from("osm_places").select("id,lat,lon").is("located_at", null).eq("active", true).limit(p.limit ?? 1500);
  const list = data ?? [];
  let ok = 0, none = 0, err = 0;
  for (let i = 0; i < list.length; i += 8) {
    await Promise.all(list.slice(i, i + 8).map(async (o: any) => {
      try {
        const m = await municipality(o.lat, o.lon);
        await db.from("osm_places").update({ municipality: m, located_at: new Date().toISOString() }).eq("id", o.id);
        if (m) ok++; else none++;
      } catch { err++; }
    }));
  }
  return { total: list.length, ok, none, err };
}

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { db: { schema: "kinderagenda" } });
  const given = req.headers.get("x-cron-secret");
  const { data: secret } = await db.rpc("cron_secret");
  if (!given || !secret || given !== secret) return json({ error: "unauthorized" }, 401);
  const p = req.method === "POST" ? await req.json().catch(() => ({})) : {};
  const job = p.action === "locate" ? locate(db, p) : load(db, p);
  // @ts-ignore EdgeRuntime ist global
  EdgeRuntime.waitUntil(job.then((r) => console.log(JSON.stringify(r))).catch((e) => console.error(e)));
  return json({ started: true, action: p.action ?? "load" }, 202);
});
