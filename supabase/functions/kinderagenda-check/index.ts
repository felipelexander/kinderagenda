// kinderagenda-check – Eltern-Check nach dem Besuch eines Ausflugsziels oder einer Wanderung.
//
// POST (JSON, öffentlich): { lang, kind: "attraction"|"hike", slug, child_ages: number[], rating 1–5,
//   stayed_minutes?, stroller_ok?, rain_ok?, tip?, display_name?, contact_email?, consent: true, website2 (Honeypot) }
//   → Zahlen sofort veröffentlicht. Ein freier Tipp kommt in die Freigabe (E-Mail an KINDERAGENDA_REVIEW_EMAIL).
// GET ?token=…&decision=approve|reject: Tipp freigeben/ablehnen (Antwort als Text).
//
// Schutz: Honeypot, höchstens 10 Checks pro IP und Tag, 1 pro Ziel und IP in 30 Tagen; IP nur gehasht.
// Regeln: keine KI (kurze Angaben, keine Kosten); kein insert().select() (id selbst gesetzt); Unbekanntes bleibt NULL.

import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const FROM = "Kinderagenda <noreply@frilingue.ch>";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST, GET, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const text = (t: string, s = 200) => new Response(t, { status: s, headers: { "Content-Type": "text/plain; charset=utf-8" } });
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const db = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { db: { schema: "kinderagenda" } });

async function sha(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
async function mail(to: string, subject: string, body: string) {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) throw new Error("RESEND_API_KEY missing");
  const r = await fetch("https://api.resend.com/emails", { method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], subject, html: body }) });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
}

function validate(i: Record<string, any>) {
  const errors: string[] = [];
  const lang = ["de", "fr", "it", "en"].includes(i.lang) ? i.lang : "de";
  const kind = i.kind === "hike" ? "hike" : i.kind === "attraction" ? "attraction" : null;
  if (!kind) errors.push("kind");
  const slug = typeof i.slug === "string" && /^[a-z0-9-]{1,80}$/.test(i.slug) ? i.slug : null;
  if (!slug) errors.push("slug");
  const ages = Array.isArray(i.child_ages) ? [...new Set(i.child_ages.map(Number).filter((n: number) => Number.isInteger(n) && n >= 0 && n <= 17))].slice(0, 8) as number[] : [];
  if (!ages.length) errors.push("child_ages");
  const rating = Number(i.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.push("rating");
  const mins = i.stayed_minutes == null || i.stayed_minutes === "" ? null : Number(i.stayed_minutes);
  if (mins != null && (!Number.isInteger(mins) || mins < 15 || mins > 720)) errors.push("stayed_minutes");
  const tri = (x: any) => (x === true || x === "yes" ? true : x === false || x === "no" ? false : null);
  const tip = typeof i.tip === "string" ? i.tip.trim().slice(0, 400) || null : null;
  if (tip && tip.length < 10) errors.push("tip");
  const name = typeof i.display_name === "string" ? i.display_name.trim().slice(0, 40) || null : null;
  const email = typeof i.contact_email === "string" && i.contact_email.trim() ? i.contact_email.trim().toLowerCase() : null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.push("contact_email");
  if (i.consent !== true) errors.push("consent");
  return { errors, v: { lang, kind, slug, ages: ages.sort((a, b) => a - b), rating, mins, stroller: tri(i.stroller_ok), rain: tri(i.rain_ok), tip, name, email } };
}

async function handleSubmit(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return json({ ok: false, errors: ["body"] }, 400);
  if (body.website2) return json({ ok: true }); // Honeypot: still annehmen, nichts speichern
  const { errors, v } = validate(body);
  if (errors.length) return json({ ok: false, errors }, 422);

  const sb = db();
  const table = v.kind === "hike" ? "hikes" : "attractions";
  const { data: target } = await sb.from(table).select("id,name").eq("slug", v.slug).eq("status", "published").maybeSingle();
  if (!target) return json({ ok: false, errors: ["slug"] }, 404);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const ipHash = await sha(`kinderagenda-check:${ip}`);
  const col = v.kind === "hike" ? "hike_id" : "attraction_id";
  const day = new Date(Date.now() - 864e5).toISOString(), month = new Date(Date.now() - 30 * 864e5).toISOString();
  const [{ count: perDay }, { count: same }] = await Promise.all([
    sb.from("parent_checks").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", day),
    sb.from("parent_checks").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).eq(col, target.id).gte("created_at", month),
  ]);
  if ((perDay ?? 0) >= 10) return json({ ok: false, errors: ["rate_limit"] }, 429);
  if ((same ?? 0) >= 1) return json({ ok: false, errors: ["duplicate"] }, 409);

  const id = crypto.randomUUID();
  const token = v.tip ? [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, "0")).join("") : null;
  const { error } = await sb.from("parent_checks").insert({
    id, [col]: target.id, child_ages: v.ages, rating: v.rating, stayed_minutes: v.mins, stroller_ok: v.stroller, rain_ok: v.rain,
    tip: v.tip, display_name: v.name, contact_email: v.email, lang: v.lang, ip_hash: ipHash,
    status: "published", tip_status: v.tip ? "review" : "none", decision_token: token,
  });
  if (error) { console.error(error); return json({ ok: false, errors: ["server"] }, 500); }

  if (v.tip && token) {
    const to = Deno.env.get("KINDERAGENDA_REVIEW_EMAIL");
    if (to) {
      const base = `${Deno.env.get("SUPABASE_URL")}/functions/v1/kinderagenda-check?token=${token}`;
      try {
        await mail(to, `Eltern-Tipp: ${target.name}`, `<p><b>${esc(target.name)}</b> (${v.kind === "hike" ? "Wanderung" : "Ausflugsziel"})</p>
          <p>Kinder: ${esc(v.ages.join(", "))} Jahre · Bewertung ${v.rating}/5${v.mins ? ` · ${v.mins} Min.` : ""}</p>
          <blockquote>${esc(v.tip)}</blockquote><p>Name: ${esc(v.name ?? "–")}</p>
          <p><a href="${base}&decision=approve">Tipp freigeben</a> &nbsp; <a href="${base}&decision=reject">Ablehnen</a></p>`);
      } catch (e) { console.error("mail", e); }
    }
  }
  return json({ ok: true, tip_in_review: !!v.tip });
}

async function handleDecision(url: URL) {
  const token = url.searchParams.get("token") ?? "";
  const choice = url.searchParams.get("decision");
  if (!/^[0-9a-f]{48}$/.test(token) || !["approve", "reject"].includes(choice ?? "")) return text("Ungültiger Link.", 400);
  const sb = db();
  const { data: c } = await sb.from("parent_checks").select("id,tip,display_name,tip_status").eq("decision_token", token).maybeSingle();
  if (!c) return text("Link ungültig.", 404);
  const approve = choice === "approve";
  // atomar: nur entscheiden, wenn noch offen
  const { data: upd } = await sb.from("parent_checks").update({
    tip_status: approve ? "approved" : "rejected", tip_public: approve ? c.tip : null, name_public: approve ? c.display_name : null,
  }).eq("id", c.id).eq("tip_status", "review").select("id");
  if (!upd?.length) return text(`Schon entschieden (${c.tip_status}).`);
  return text(approve ? "Tipp freigegeben. Er erscheint beim nächsten Neubau der Website." : "Tipp abgelehnt. Die Zahlen des Checks bleiben.");
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    if (url.searchParams.has("token")) return await handleDecision(url);
    if (req.method === "POST") return await handleSubmit(req);
    return json({ ok: false }, 405);
  } catch (e) {
    console.error(e);
    return json({ ok: false, errors: ["server"] }, 500);
  }
});
