// kinderagenda-camps – öffentliche Lese-Schnittstelle für Klassenlager-Programme (Schoolweeks und andere Seiten).
//
// Liefert pro Lager-Region (kinderagenda.camp_regions) die geprüften Ausflugsziele und Wanderungen im Umkreis,
// sortiert nach Distanz zum Haus, mit den Schulangaben (school_info). Nur veröffentlichte Einträge, nur Felder,
// die auch auf familymap.ch öffentlich sind. Keine KI, keine Schreibrechte.
//
//   GET /functions/v1/kinderagenda-camps                 → Liste der Regionen
//   GET /functions/v1/kinderagenda-camps?region=nendaz   → Region mit Zielen und Wanderungen
//   optional &lang=de|fr|it|en (Texte in dieser Sprache, Standard de)
//
// Angaben stammen wörtlich von den offiziellen Seiten (Quellen in source_urls). Preise und Öffnungszeiten von
// Ausflugszielen werden nicht gespeichert – ausser dem Schultarif, wenn er wörtlich belegt ist (school.price).

import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "GET, OPTIONS" };
const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "public, max-age=3600" } });
const km = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)) * 10) / 10;
};
const LANGS = ["de", "fr", "it", "en"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "GET") return out({ error: "GET only" }, 405);
  const url = new URL(req.url);
  const lang = LANGS.includes(url.searchParams.get("lang") ?? "") ? url.searchParams.get("lang")! : "de";
  const key = url.searchParams.get("region");
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { db: { schema: "kinderagenda" } });

  const { data: regions, error } = await db.from("camp_regions").select("key,name_de,name_fr,lat,lon,radius_km,cantons,venue_slugs,sort").order("sort");
  if (error) return out({ error: "regions unavailable" }, 500);
  const pub = (r: any) => ({ key: r.key, name: lang === "fr" ? r.name_fr : r.name_de, lat: r.lat, lon: r.lon, radius_km: r.radius_km, cantons: r.cantons, venue_slugs: r.venue_slugs });
  if (!key) return out({ regions: (regions ?? []).map(pub) });
  const region = (regions ?? []).find((r: any) => r.key === key);
  if (!region) return out({ error: "unknown region", regions: (regions ?? []).map((r: any) => r.key) }, 404);

  const [{ data: attrs }, { data: hikes }] = await Promise.all([
    db.from("attractions").select("slug,name,kind,canton,locality,address,lat,lon,website,age_min,age_max,rain_ok,stroller_ok,duration_hint,highlights,highlights_fr,highlights_it,highlights_en,summary_de,summary_fr,summary_it,summary_en,source_urls,image_url,image_page,image_author,image_license,image_license_url,school_info,verified_at")
      .eq("status", "published").not("lat", "is", null),
    db.from("hikes").select("slug,name,canton,locality,start_point,end_point,transport_stop,distance_km,ascent_m,descent_m,duration_min,min_age,stroller_ok,season,highlights,highlights_fr,highlights_it,highlights_en,summary_de,summary_fr,summary_it,summary_en,source_urls,lat,lon,verified_at")
      .eq("status", "published").not("lat", "is", null),
  ]);
  const hl = (x: any) => (lang === "de" ? x.highlights : x[`highlights_${lang}`]) ?? [];
  const near = (xs: any[]) => xs.map((x) => ({ x, d: km(region, x) })).filter(({ x, d }) => d <= region.radius_km && (!region.cantons?.length || region.cantons.includes(x.canton))).sort((p, q) => p.d - q.d);
  // Schulangaben: nur die belegten Werte, keine internen Prüfdaten. true = auf der Seite belegt, null = steht nicht da
  // (heisst nicht "nein"). levels: Schulstufen (kindergarten, unterstufe, mittelstufe, oberstufe, sek2) mit Zitat.
  const school = (s: any) => !s || s.result !== "checked" ? null : {
    offer: s.offer ?? null, price: s.price ?? null, booking_required: s.booking_required ?? null,
    levels: s.levels?.length ? s.levels : null, levels_quote: s.levels?.length ? s.levels_quote : null,
    program: (lang === "fr" ? s.program_fr : s.program_de) ?? null, source: s.source ?? null, checked_at: s.checked_at,
  };
  const page = (path: string) => `https://familymap.ch${lang === "de" ? "" : "/" + lang}${path}`;

  return out({
    region: pub(region),
    attractions: near(attrs ?? []).map(({ x, d }) => ({
      slug: x.slug, name: x.name, kind: x.kind, locality: x.locality, canton: x.canton, address: x.address, lat: x.lat, lon: x.lon, distance_km: d,
      website: x.website, age_min: x.age_min, age_max: x.age_max, rain_ok: x.rain_ok, stroller_ok: x.stroller_ok, duration_hint: x.duration_hint,
      highlights: hl(x), summary: x[`summary_${lang}`], source_urls: x.source_urls, verified_at: x.verified_at,
      image: x.image_url ? { url: x.image_url, page: x.image_page, author: x.image_author, license: x.image_license, license_url: x.image_license_url } : null,
      school: school(x.school_info),
    })),
    hikes: near(hikes ?? []).map(({ x, d }) => ({
      slug: x.slug, name: x.name, locality: x.locality, canton: x.canton, lat: x.lat, lon: x.lon, distance_km: d,
      start_point: x.start_point, end_point: x.end_point, transport_stop: x.transport_stop, distance: x.distance_km, ascent_m: x.ascent_m, descent_m: x.descent_m,
      duration_min: x.duration_min, min_age: x.min_age, stroller_ok: x.stroller_ok, season: x.season,
      highlights: hl(x), summary: x[`summary_${lang}`], source_urls: x.source_urls, verified_at: x.verified_at,
    })),
    familymap: page("/karte"),
    note: "Angaben wörtlich von den offiziellen Seiten belegt (source_urls). Öffnungszeiten und allgemeine Preise beim Anbieter prüfen.",
  });
});
