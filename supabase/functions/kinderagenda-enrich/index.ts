// kinderagenda-enrich – Koordinaten und Fotos ergänzen, ohne KI.
//
// Ausflugsziele: Wikidata-Eintrag suchen (Land Schweiz, Koordinaten in der Nähe des Orts) → Koordinaten (P625)
//   und Bild (P18) von Wikimedia Commons, nur mit freier Lizenz und Urheber. Sonst Koordinaten von swisstopo.
// Wanderungen: Startpunkt + Ort bei swisstopo nachschlagen.  Termine: Ort (PLZ + Ortschaft) bei swisstopo, mit Cache.
// Nur Felder, die noch leer sind, werden gesetzt; enriched_at markiert erledigte Zeilen.
//
// Aufruf: POST mit Header x-cron-secret, Body { what?: "attractions"|"hikes"|"events"|"all", limit?: number, force?: boolean }

import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const UA = "FamilyMapBot/1.0 (+https://familymap.ch)";
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b, null, 2), { status: s, headers: { "Content-Type": "application/json" } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const stripHtml = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/\s+/g, " ").trim();
const km = (a: [number, number], b: [number, number]) => {
  const R = 6371, r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
};

async function getJson(url: string) {
  const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`${r.status} ${url.slice(0, 80)}`);
  return r.json();
}

// swisstopo SearchServer (frei nutzbar). origins: gg25 = Gemeinde, zipcode, address, gazetteer = Orts-/Flurnamen
const kmBetween = (a: [number, number], b: [number, number]) => {
  const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
};

// Nur Treffer, deren Name die Suche enthält und deren Kanton (falls angegeben) stimmt. Ohne diese Prüfung
// fand „Braunwald“ (keine Gemeinde) am 10.12.2026 Braunau TG und „Niederurnen“ einen Ort im Kanton Zürich.
const plain = (s: string) => s.replace(/<[^>]+>/g, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
async function swisstopo(q: string, origins: string, opts: { name?: string; canton?: string } = {}): Promise<[number, number] | null> {
  const u = `https://api3.geo.admin.ch/rest/services/api/SearchServer?type=locations&limit=10&sr=4326&origins=${origins}&searchText=${encodeURIComponent(q)}`;
  try {
    const j = await getJson(u);
    for (const r of j.results ?? []) {
      const a = r?.attrs;
      if (!a || typeof a.lat !== "number" || typeof a.lon !== "number") continue;
      const label = plain(String(a.label ?? ""));
      if (opts.name && !label.includes(plain(opts.name))) continue;
      const kt = label.match(/\(([a-z]{2})\)/)?.[1];
      if (opts.canton && kt && kt !== opts.canton.toLowerCase()) continue;
      return [a.lat, a.lon];
    }
    return null;
  } catch { return null; }
}
const localityCache = new Map<string, [number, number] | null>();
async function locality(name: string, zip?: string | null, canton?: string | null) {
  const key = `${zip ?? ""} ${name} ${canton ?? ""}`.trim();
  if (localityCache.has(key)) return localityCache.get(key)!;
  const o = { name, canton: canton ?? undefined };
  const p = (zip ? await swisstopo(`${zip} ${name}`, "zipcode", o) : null) ?? await swisstopo(name, "gg25,zipcode", o)
    ?? await swisstopo(name, "gazetteer", o);
  localityCache.set(key, p);
  return p;
}

// Wikidata: passenden Eintrag in der Schweiz finden
async function wikidata(name: string, near: [number, number] | null) {
  const seen = new Set<string>();
  for (const lang of ["de", "fr", "it", "en"]) {
    let s: any;
    try { s = await getJson(`https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&type=item&limit=5&language=${lang}&uselang=${lang}&search=${encodeURIComponent(name)}`); }
    catch { continue; }
    const ids = (s.search ?? []).map((x: any) => x.id).filter((id: string) => !seen.has(id));
    ids.forEach((id: string) => seen.add(id));
    if (!ids.length) continue;
    const e = await getJson(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|labels&ids=${ids.join("|")}`);
    for (const id of ids) {
      const c = e.entities?.[id]?.claims ?? {};
      const inCH = (c.P17 ?? []).some((x: any) => x.mainsnak?.datavalue?.value?.id === "Q39");
      const coord = c.P625?.[0]?.mainsnak?.datavalue?.value;
      if (!inCH || !coord) continue;
      const pos: [number, number] = [coord.latitude, coord.longitude];
      if (near && km(near, pos) > 25) continue; // gleicher Name, anderer Ort
      const labels = Object.values(e.entities[id].labels ?? {}).map((l: any) => norm(l.value));
      const want = norm(name).split(" ").filter((w) => w.length > 3);
      if (want.length && !labels.some((l) => want.some((w) => l.includes(w)))) continue;
      return { id, pos, image: c.P18?.[0]?.mainsnak?.datavalue?.value as string | undefined };
    }
  }
  return null;
}

const FREE = /^(cc[ -]?by|cc[ -]?zero|cc0|public domain|pd)/i;
async function commons(file: string) {
  const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1000&titles=${encodeURIComponent("File:" + file)}`;
  const j = await getJson(u);
  const page: any = Object.values(j.query?.pages ?? {})[0];
  const ii = page?.imageinfo?.[0];
  const m = ii?.extmetadata ?? {};
  const license = m.LicenseShortName?.value ? stripHtml(m.LicenseShortName.value) : null;
  const author = m.Artist?.value ? stripHtml(m.Artist.value).slice(0, 120) : null;
  if (!ii?.thumburl || !license || !FREE.test(license)) return null; // nur freie Lizenzen
  if (!author && !/public domain|cc0|zero/i.test(license)) return null; // CC BY braucht Urheber
  return { url: ii.thumburl as string, page: ii.descriptionurl as string, author, license, licenseUrl: m.LicenseUrl?.value ?? null };
}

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

async function run(db: any, p: any) {
  const what = p.what ?? "all", limit = p.limit ?? 200, now = new Date().toISOString();
  const report: any = {};

  if (what === "all" || what === "attractions") {
    let q = db.from("attractions").select("id,name,locality,canton,address,lat,lon,image_url").eq("status", "published");
    if (!p.force) q = q.is("enriched_at", null);
    const { data } = await q.limit(limit);
    const r = report.attractions = { total: data?.length ?? 0, wikidata: 0, photo: 0, swisstopo: 0, none: 0 };
    for (const a of data ?? []) {
      const near = await locality(a.locality, null, a.canton);
      let patch: any = { enriched_at: now };
      try {
        const w = await wikidata(a.name, near);
        if (w) {
          r.wikidata++;
          if (a.lat == null) Object.assign(patch, { lat: w.pos[0], lon: w.pos[1], geo_source: "wikidata" });
          if (w.image && !a.image_url) {
            const img = await commons(w.image).catch(() => null);
            if (img) { r.photo++; Object.assign(patch, { image_url: img.url, image_page: img.page, image_author: img.author, image_license: img.license, image_license_url: img.licenseUrl }); }
          }
        }
      } catch (e) { console.error(a.name, e); }
      if (patch.lat == null && a.lat == null) {
        const pos = (a.address ? await swisstopo(`${a.address}`, "address", { canton: a.canton }) : null) ?? near;
        if (pos) { r.swisstopo++; Object.assign(patch, { lat: pos[0], lon: pos[1], geo_source: "swisstopo" }); } else r.none++;
      }
      await db.from("attractions").update(patch).eq("id", a.id);
      await sleep(300); // höflich zu Wikimedia
    }
  }

  if (what === "all" || what === "hikes") {
    let q = db.from("hikes").select("id,locality,canton,start_point").eq("status", "published");
    if (!p.force) q = q.is("enriched_at", null);
    const { data } = await q.limit(limit);
    const r = report.hikes = { total: data?.length ?? 0, start: 0, locality: 0, none: 0 };
    for (const h of data ?? []) {
      let start = h.start_point ? await swisstopo(`${h.start_point} ${h.locality}`, "gazetteer,address", { canton: h.canton }) : null;
      const town = await locality(h.locality, null, h.canton);
      // Der Startpunkt wird schweizweit gesucht: „Ochsenplatz“ traf 10.12.2026 einen Ort bei Zürich statt Niederurnen.
      // Liegt der Treffer weiter als 15 km vom Ort, gilt der Ort.
      if (start && town && kmBetween(start, town) > 15) start = null;
      const pos = start ?? town;
      if (start) r.start++; else if (pos) r.locality++; else r.none++;
      await db.from("hikes").update({ enriched_at: now, ...(pos && { lat: pos[0], lon: pos[1], geo_source: "swisstopo" }) }).eq("id", h.id);
    }
  }

  if (what === "all" || what === "events") {
    let q = db.from("events").select("id,zip,locality").eq("status", "published").not("locality", "is", null);
    if (!p.force) q = q.is("enriched_at", null);
    const { data } = await q.limit(limit * 5);
    const r = report.events = { total: data?.length ?? 0, located: 0, none: 0 };
    for (const e of data ?? []) {
      const pos = await locality(e.locality, e.zip);
      if (pos) r.located++; else r.none++;
      await db.from("events").update({ enriched_at: now, ...(pos && { lat: pos[0], lon: pos[1], geo_source: "swisstopo" }) }).eq("id", e.id);
    }
  }
  return report;
}
