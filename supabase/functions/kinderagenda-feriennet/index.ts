// kinderagenda-feriennet – holt Ferienpass-Angebote aus Pro-Juventute-Feriennet-Instanzen.
//
// Jede Instanz (z. B. https://engadin-stmoritz.feriennet.projuventute.ch) liefert unter
// /activities/json eine strukturierte Liste: Titel, Lead, Alter, Preis, Daten, Ort, Tags, URL.
// Daraus wird pro Termin ein Event in kinderagenda.events.
//
// Regeln (siehe README / Plan):
// - Fakten übernehmen, keine fremden Texte: Die Kurzbeschreibung schreibt Claude neu, in vier Sprachen.
// - Unbekannt bleibt NULL (Preis, Alter). Ein Preis von 0 nur, wenn Feriennet ihn so liefert.
// - Neue Einträge: status 'review', ausser die Quelle ist als trusted markiert.
// - Bestehende Einträge: Fakten aktualisieren, Status und Texte bleiben.
// - Crawl-delay 10 s gilt pro Host; jede Instanz ist ein eigener Host und wird einmal abgefragt.
//
// Aufruf: POST mit Header x-cron-secret (Vault: kinderagenda_cron_secret),
// Body { dryRun?: boolean, source?: "<url>", maxSummaries?: number }

import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import Anthropic from "npm:@anthropic-ai/sdk@1.14.0";

const MODEL = "claude-opus-5-5";
const UA = "kinderagenda.ch-bot/0.1 (+https://kinderagenda.ch)";
const LANGS = ["de", "fr", "it", "en"] as const;

type Activity = {
  provider?: string | null;
  url: string;
  title: string;
  lead?: string | null;
  age?: { min?: number | null; max?: number | null } | null;
  cost?: { min?: number | null; max?: number | null } | null;
  dates?: { start_date: string; start_time: string; end_date: string; end_time: string }[];
  location?: string | null;
  zip_code?: string | number | null;
  tags?: string[];
};

type Source = { id: string; name: string; url: string; languages: string[] | null; trusted: boolean; region: string | null };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body, null, 2), { status, headers: { "Content-Type": "application/json" } });

// Lokale Zürcher Zeit → ISO mit richtigem Offset (Sommer-/Winterzeit).
function zurichIso(date: string, time: string): string {
  const t = time.length === 5 ? `${time}:00` : time;
  const probe = new Date(`${date}T${t}Z`);
  const tz = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Zurich", timeZoneName: "longOffset" })
    .formatToParts(probe).find((p) => p.type === "timeZoneName")?.value ?? "GMT+01:00";
  const offset = tz.replace("GMT", "") || "+00:00";
  return `${date}T${t}${offset}`;
}

function slugify(s: string): string {
  return s.toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue")
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/g, "");
}

async function shortHash(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].slice(0, 3).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const SUMMARY_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["items"],
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "is_activity", "de", "fr", "it", "en"],
        properties: {
          id: { type: "string" },
          is_activity: { type: "boolean" },
          de: { type: "string" }, fr: { type: "string" }, it: { type: "string" }, en: { type: "string" },
        },
      },
    },
  },
};

const SYSTEM = `You write short listing texts for kinderagenda.ch, a calendar of activities for children in Switzerland.
For each activity you get the facts and the organiser's own description. Write a new description of two to three
sentences in German (Swiss spelling, "ss" not "ß"), French, Italian and English.
- Use only facts that are in the input. Do not invent prices, places, times, ages or equipment.
- Do not copy sentences or distinctive phrases from the organiser's text; say it in your own words.
- No marketing tone, no exclamation marks, no year numbers.
- Leave out booking rules and internal details (e.g. "only with a valid SwissPass") unless they matter to a parent deciding.
Set is_activity to false when the entry is not a bookable activity for children but a notice, placeholder or
administrative item (e.g. "offers will be published here soon", a membership fee, a pass or ticket order on its own);
still write the four texts.
Return one item per activity, with the given id.`;

async function writeSummaries(client: Anthropic, acts: Activity[]): Promise<Map<string, Record<string, string>>> {
  const input = acts.map((a, i) => ({
    id: String(i),
    title: a.title,
    organiser_text: a.lead ?? "",
    age: a.age ?? null,
    location: (a.location ?? "").trim(),
    tags: a.tags ?? [],
  }));
  const res = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema: SUMMARY_SCHEMA } },
    system: SYSTEM,
    messages: [{ role: "user", content: JSON.stringify(input) }],
  } as any);
  if (res.stop_reason === "refusal") throw new Error("Claude refused the summary request");
  const text = res.content.find((b: any) => b.type === "text") as any;
  const parsed = JSON.parse(text?.text ?? "{}") as { items: ({ id: string } & Record<string, string>)[] };
  const out = new Map<string, Record<string, string>>();
  for (const it of parsed.items ?? []) {
    const a = acts[Number(it.id)];
    if (a) out.set(a.url, { de: it.de, fr: it.fr, it: it.it, en: it.en, notActivity: it.is_activity === false ? "1" : "" });
  }
  return out;
}

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    db: { schema: "kinderagenda" },
  });
  // Nur der Zeitplan (pg_cron mit x-cron-secret aus dem Vault) darf starten: jeder Lauf kostet Claude-Aufrufe.
  const given = req.headers.get("x-cron-secret");
  const { data: secret } = await db.rpc("cron_secret");
  if (!given || !secret || given !== secret) return json({ error: "unauthorized" }, 401);

  const params = req.method === "POST" ? await req.json().catch(() => ({})) : {};
  // Probelauf antwortet direkt; ein echter Lauf dauert wegen der Claude-Aufrufe länger als das
  // 150-s-Limit der HTTP-Verbindung und läuft deshalb im Hintergrund weiter (Ergebnis im Log und in sources).
  if (params.dryRun) return json(await run(db, params));
  // @ts-ignore EdgeRuntime ist in Supabase Edge Functions global
  EdgeRuntime.waitUntil(run(db, params).then((r) => console.log(JSON.stringify(r))).catch((e) => console.error(e)));
  return json({ started: true }, 202);
});

async function run(db: any, params: any) {
  const dryRun = !!params.dryRun;
  const maxSummaries = Number(params.maxSummaries ?? 40);
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  const claude = apiKey ? new Anthropic({ apiKey }) : null;

  let q = db.from("sources").select("id,name,url,languages,trusted,region")
    .eq("active", true).eq("kind", "api").ilike("url", "%projuventute.ch%");
  if (params.source) q = q.eq("url", params.source);
  const { data: sources, error: srcErr } = await q;
  if (srcErr) return { error: srcErr.message };

  const [{ data: places }, { data: cats }] = await Promise.all([
    db.from("places").select("id,name_de,name_fr"),
    db.from("categories").select("id,key"),
  ]);
  const catId = new Map((cats ?? []).map((c: any) => [c.key, c.id]));
  const today = new Date().toISOString().slice(0, 10);
  const report: any[] = [];
  let summariesLeft = maxSummaries;

  for (const src of (sources ?? []) as Source[]) {
    const r: any = { source: src.name, activities: 0, upcoming: 0, inserted: 0, updated: 0, waitingForText: 0 };
    try {
      const res = await fetch(`${src.url.replace(/\/$/, "")}/activities/json`, { headers: { "User-Agent": UA } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.json();
      const acts: Activity[] = body.activities ?? [];
      r.activities = acts.length;
      r.period = body.period_name ?? null;
      const lang = src.languages?.[0] ?? "de";

      // Termine bauen (nur kommende, nur für Kinder)
      type Row = Record<string, unknown> & { dedupe_key: string; source_url: string };
      const rows: { row: Row; act: Activity }[] = [];
      for (const a of acts) {
        const ageMin = a.age?.min ?? null;
        const ageMax = a.age?.max ?? null;
        if (ageMin != null && ageMin > 16) continue;
        for (const d of a.dates ?? []) {
          if (d.end_date < today) continue;
          const dedupe_key = `feriennet:${a.url}#${d.start_date}T${d.start_time}`;
          const loc = (a.location ?? "").trim();
          // Ort ist Freitext über mehrere Zeilen, oft mit E-Mail und Website: nur Adresszeilen behalten
          const locLines = [...new Set(loc.split(/\r?\n/)
            .map((l) => l.replace(/\S+@\S+|(https?:\/\/|www\.)\S+/gi, "").replace(/\s+/g, " ").trim())
            .filter(Boolean))];
          const zip = a.zip_code != null ? String(a.zip_code) : "";
          const addrText = locLines.join(", ");
          // "8570 Weinfelden" in einer Zeile → PLZ und Ort
          let zipFound = zip, locality: string | null = null;
          for (const l of [...locLines].reverse()) {
            const m = l.match(/\b(\d{4})\s+([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ .'\-\/]*?)\s*$/);
            if (m) { zipFound = m[1]; locality = m[2].trim(); break; }
          }
          const place = (places ?? []).find((p: any) =>
            new RegExp(`\\b(${p.name_de}|${p.name_fr})\\b`, "i").test(loc));
          const cMin = a.cost?.min ?? null, cMax = a.cost?.max ?? null;
          const allDay = d.start_time.startsWith("00:00") && d.end_time.startsWith("23:59");
          rows.push({
            act: a,
            row: {
              dedupe_key,
              slug: `${slugify(a.title)}-${d.start_date}-${await shortHash(dedupe_key)}`,
              source_id: src.id,
              source_url: a.url,
              registration_url: a.url,
              title: a.title.trim(),
              lang,
              starts_at: zurichIso(d.start_date, d.start_time),
              ends_at: zurichIso(d.end_date, d.end_time),
              all_day: allDay,
              place_id: place?.id ?? null,
              zip: zipFound || null,
              locality,
              canton: src.region && /^[A-Z]{2}$/.test(src.region) ? src.region : null,
              venue_name: locLines[0] || null,
              address: locLines.length > 1 || (zip && !addrText.includes(zip))
                ? [locLines.slice(1).join(", "), zip && !addrText.includes(zip) ? zip : ""].filter(Boolean).join(", ") || null
                : null,
              age_min: ageMin != null && ageMin <= 18 ? ageMin : null,
              age_max: ageMax != null && ageMax <= 18 ? ageMax : null,
              price_chf: cMin != null && cMin === cMax ? cMin : null,
              price_note: cMin != null && cMax != null && cMin !== cMax ? `CHF ${cMin}–${cMax}` : null,
              organizer_name: a.provider?.trim() || null,
              extracted_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
          });
        }
      }
      r.upcoming = rows.length;
      if (!rows.length || dryRun) { report.push(r); if (!dryRun) await markFetched(db, src, r, null); continue; }

      // Bestehende Einträge und vorhandene Texte (pro Angebot) holen
      const { data: existing } = await db.from("events")
        .select("id,dedupe_key,source_url,summary_de,summary_fr,summary_it,summary_en")
        .in("source_url", [...new Set(rows.map((x) => x.row.source_url))]);
      const byKey = new Map((existing ?? []).map((e: any) => [e.dedupe_key, e]));
      const textByUrl = new Map<string, Record<string, string>>();
      for (const e of existing ?? []) if (e.summary_de) textByUrl.set(e.source_url, {
        de: e.summary_de, fr: e.summary_fr, it: e.summary_it, en: e.summary_en });

      // Neue Texte schreiben lassen (pro Angebot einmal, in Paketen)
      const needText = [...new Map(rows.filter((x) => !textByUrl.has(x.row.source_url))
        .map((x) => [x.act.url, x.act])).values()];
      if (claude && needText.length && summariesLeft > 0) {
        const todo = needText.slice(0, summariesLeft);
        for (let i = 0; i < todo.length; i += 10) {
          const got = await writeSummaries(claude, todo.slice(i, i + 10));
          got.forEach((v, k) => textByUrl.set(k, v));
        }
        summariesLeft -= todo.length;
      }

      for (const { row } of rows) {
        const prev = byKey.get(row.dedupe_key);
        const text = textByUrl.get(row.source_url);
        if (prev) {
          const upd: Record<string, unknown> = { ...row };
          delete upd.slug; // URL bleibt stabil
          if (!prev.summary_de && text) LANGS.forEach((l) => (upd[`summary_${l}`] = text[l]));
          if (!prev.summary_de && text?.notActivity) { upd.status = "rejected"; upd.review_reason = "Laut Claude kein Angebot (Hinweis/Platzhalter)"; }
          const { error } = await db.from("events").update(upd).eq("id", prev.id);
          if (error) throw new Error(error.message);
          r.updated++;
        } else {
          const id = crypto.randomUUID(); // kein insert().select(): id selbst setzen
          const ins: Record<string, unknown> = { ...row, id, status: src.trusted ? "published" : "review" };
          if (text) LANGS.forEach((l) => (ins[`summary_${l}`] = text[l]));
          if (text?.notActivity) { ins.status = "rejected"; ins.review_reason = "Laut Claude kein Angebot (Hinweis/Platzhalter)"; r.rejected = (r.rejected ?? 0) + 1; }
          else if (!text) { ins.status = "draft"; ins.review_reason = "Kurzbeschreibung fehlt noch"; r.waitingForText++; }
          const { error } = await db.from("events").insert(ins);
          if (error) throw new Error(error.message);
          r.inserted++;
        }
      }
      // Kategorien: Feriennet-Angebote sind immer "ferienpass"; Claude ordnet die Themen zu
      if (claude) await classify(db, claude, src.id, catId, r);
      // Entwürfe, die inzwischen einen Text haben, in die Prüfung geben
      await db.from("events").update({ status: src.trusted ? "published" : "review", review_reason: null })
        .eq("source_id", src.id).eq("status", "draft").not("summary_de", "is", null);
      await markFetched(db, src, r, null);
    } catch (e) {
      r.error = String((e as Error).message ?? e);
      if (!dryRun) await markFetched(db, src, r, r.error);
    }
    report.push(r);
  }
  return { dryRun, sources: report.length, report };
}

async function markFetched(db: any, src: Source, r: any, err: string | null) {
  await db.from("sources").update({
    last_fetched_at: new Date().toISOString(),
    last_event_count: r.upcoming ?? 0,
    last_error: err,
  }).eq("id", src.id);
}

const THEMES = ["sport", "workshop", "natur", "technik", "kochen", "musik", "theater", "museum", "ausflug", "markt", "sprachcamp"];

async function classify(db: any, client: Anthropic, sourceId: string, catId: Map<string, string>, r: any) {
  const { data } = await db.from("events").select("id,title,summary_de")
    .eq("source_id", sourceId).not("summary_de", "is", null).is("themes_classified_at", null);
  const todo = data ?? [];
  if (!todo.length) return;
  const schema = {
    type: "object", additionalProperties: false, required: ["items"],
    properties: { items: { type: "array", items: {
      type: "object", additionalProperties: false, required: ["id", "themes"],
      properties: { id: { type: "string" }, themes: { type: "array", items: { type: "string", enum: THEMES } } },
    } } },
  };
  for (let i = 0; i < todo.length; i += 25) {
    const batch = todo.slice(i, i + 25);
    const res = await client.beta.messages.create({
      model: MODEL, max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
      output_config: { effort: "low", format: { type: "json_schema", schema } },
      system: `Assign one to three themes to each children's activity, from this list: ${THEMES.join(", ")}.
workshop = arts and crafts; natur = nature and animals; technik = science, technology, professions; ausflug = outing or visit
to a company, farm or institution; markt = market; sprachcamp = language camp. Use only themes that clearly fit.`,
      messages: [{ role: "user", content: JSON.stringify(batch.map((e: any, k: number) => ({ id: String(k), title: e.title, text: e.summary_de }))) }],
    } as any);
    if (res.stop_reason === "refusal") continue;
    const text = res.content.find((b: any) => b.type === "text") as any;
    const items = (JSON.parse(text?.text ?? "{}").items ?? []) as { id: string; themes: string[] }[];
    const links: { event_id: string; category_id: string }[] = [];
    for (const it of items) {
      const ev = batch[Number(it.id)];
      if (!ev) continue;
      for (const k of new Set([...it.themes, "ferienpass"])) {
        const cid = catId.get(k);
        if (cid) links.push({ event_id: ev.id, category_id: cid });
      }
    }
    if (links.length) {
      const { error } = await db.from("event_categories").upsert(links, { onConflict: "event_id,category_id", ignoreDuplicates: true });
      if (error) throw new Error(error.message);
    }
    const done = items.map((it) => batch[Number(it.id)]?.id).filter(Boolean);
    if (done.length) await db.from("events").update({ themes_classified_at: new Date().toISOString() }).in("id", done);
    r.classified = (r.classified ?? 0) + done.length;
  }
}
