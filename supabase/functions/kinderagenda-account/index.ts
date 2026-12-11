// kinderagenda-account – Eltern-Konten und Gemeinschaft auf FamilyMap (Philipp, 11.12.2026).
//
// Eigenes Login, nicht auth.users (dort hängen Trigger anderer Projekte). Login per 6-stelligem E-Mail-Code:
//   request_code { email, lang, website2 } → Mail mit Code (10 Min. gültig, 5 Versuche, nur gehasht gespeichert)
//   verify_code  { email, code }           → { token } (Sitzung 90 Tage; Client schickt sie als Header x-fm-session)
// Jede Funktion hat einen Schalter in kinderagenda.feature_flags und ist aus, bis Philipp sie freischaltet.
// Freischalten: signierte Links in der Montags-Erinnerung an die zentrale Inbox (GET ?flag=…&on=1&sig=…).
//
// Moderation: Jeder Beitrag und jede Nachricht geht vor dem Veröffentlichen durch die KI (Haiku, ~0.0002 USD).
//   allow → sofort sichtbar · block → abgelehnt mit Grund · review (oder KI nicht verfügbar) → zentrale Inbox mit Freigabe-Link.
//   Gemeldete Beiträge (report) werden sofort ausgeblendet und kommen in die Inbox.
// Schutz der Kinder: keine Kindernamen, keine Fotos, nur Geburtsjahre; E-Mail-Adressen sieht nie jemand anderes.
// Gemeinschaftsinhalte sehen nur angemeldete Eltern.
//
// Zeitplan (x-cron-secret): { action: "cron" } täglich – Erinnerungen, Donnerstag Wochenmail, Montag Erinnerung an Philipp
//   mit den noch ausgeschalteten Funktionen und dem Stand der Absender-Domain.
// Einrichtung (x-cron-secret): { action: "resend_domain", verify?: true } legt familymap.ch bei Resend an und gibt die DNS-Einträge zurück.
//
// Regeln: kein insert().select() auf fremde Rechte (ids selbst gesetzt); Unbekanntes bleibt NULL.

import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import { makeAI, BudgetExceeded } from "../_shared/ai.ts";
import { notifyCentral } from "../_shared/notify.ts";

type Lang = "de" | "fr" | "it" | "en";
const SITE = "https://familymap.ch";
const DOMAIN = "familymap.ch";
const FROM = `FamilyMap <hallo@${DOMAIN}>`;
const FN_URL = () => `${Deno.env.get("SUPABASE_URL")}/functions/v1/kinderagenda-account`;
const ACCOUNT_PATH: Record<Lang, string> = { de: "/konto", fr: "/fr/compte", it: "/it/conto", en: "/en/account" };
const PREFIX: Record<Lang, string> = { de: "", fr: "/fr", it: "/it", en: "/en" };
const CANTONS = ["AG","AI","AR","BE","BL","BS","FR","GE","GL","GR","JU","LU","NE","NW","OW","SG","SH","SO","SZ","TG","TI","UR","VD","VS","ZG","ZH"];

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, x-fm-session", "Access-Control-Allow-Methods": "POST, GET, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const text = (t: string, s = 200) => new Response(t, { status: s, headers: { "Content-Type": "text/plain; charset=utf-8" } });
const fail = (code: string, s = 400) => json({ ok: false, error: code }, s);
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const db = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { db: { schema: "kinderagenda" } });
const uuid = () => crypto.randomUUID();
const hex = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => x.toString(16).padStart(2, "0")).join("");
const asLang = (l: unknown): Lang => (["de", "fr", "it", "en"].includes(l as string) ? l as Lang : "de");
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

async function sha(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
let secretCache: string | null = null;
async function cronSecret(sb: any) {
  if (secretCache) return secretCache;
  const { data } = await sb.rpc("cron_secret");
  secretCache = String(data ?? "");
  return secretCache;
}
async function sign(sb: any, what: string) { return (await sha(`${await cronSecret(sb)}:${what}`)).slice(0, 32); }

// ---------- Schalter ----------
async function flags(sb: any): Promise<Record<string, boolean>> {
  const { data } = await sb.from("feature_flags").select("key,enabled");
  const f: Record<string, boolean> = {};
  for (const r of data ?? []) f[r.key] = !!r.enabled;
  if (!f.login) for (const k of Object.keys(f)) f[k] = false; // ohne Login nichts
  return f;
}

// ---------- Mail ----------
async function resend(path: string, init: RequestInit = {}) {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) throw new Error("RESEND_API_KEY missing");
  const r = await fetch(`https://api.resend.com${path}`, { ...init, headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(init.headers ?? {}) } });
  const body = await r.json().catch(() => null);
  return { ok: r.ok, status: r.status, body };
}
async function domainStatus(): Promise<{ id: string | null; status: string }> {
  const r = await resend("/domains");
  if (!r.ok) return { id: null, status: `api ${r.status}` };
  const d = (r.body?.data ?? []).find((x: any) => x.name === DOMAIN);
  return d ? { id: d.id, status: d.status } : { id: null, status: "missing" };
}
async function mail(to: string, subject: string, html: string) {
  const r = await resend("/emails", { method: "POST", body: JSON.stringify({ from: FROM, to: [to], subject, html: wrap(html) }) });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${JSON.stringify(r.body)}`);
}
const wrap = (inner: string) => `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;max-width:560px;margin:0 auto;color:#17213a;line-height:1.5">
  <p style="font-weight:800;font-size:18px;margin:0 0 16px">familymap</p>${inner}
  <p style="color:#5a6680;font-size:13px;margin-top:28px">FamilyMap · ${DOMAIN}</p></div>`;

const M = {
  de: { codeSubj: "Dein FamilyMap-Code", code: (c: string) => `<p>Dein Code zum Anmelden:</p><p style="font-size:28px;font-weight:800;letter-spacing:4px">${c}</p><p>Er gilt 10 Minuten. Hast du ihn nicht angefordert? Dann ignoriere diese Mail einfach.</p>`,
    remSubj: (t: string) => `Bald: ${t}`, rem: "Ein Termin von deiner Merkliste ist bald:", msgSubj: "Neue Nachricht auf FamilyMap", msg: "Du hast eine neue Nachricht von einer anderen Familie:", open: "Auf FamilyMap öffnen",
    weekSubj: "Ideen fürs Wochenende", week: "Passend zu deinen Kindern und deiner Region am Wochenende:", stop: "Wochenmail abbestellen: im Konto unter Einstellungen.", byNote: "Dein Beitrag wurde nicht veröffentlicht" },
  fr: { codeSubj: "Ton code FamilyMap", code: (c: string) => `<p>Ton code de connexion :</p><p style="font-size:28px;font-weight:800;letter-spacing:4px">${c}</p><p>Il est valable 10 minutes. Tu ne l'as pas demandé ? Ignore simplement ce message.</p>`,
    remSubj: (t: string) => `Bientôt : ${t}`, rem: "Une date de ta liste approche :", msgSubj: "Nouveau message sur FamilyMap", msg: "Tu as un nouveau message d'une autre famille :", open: "Ouvrir sur FamilyMap",
    weekSubj: "Idées pour le week-end", week: "Adapté à tes enfants et à ta région ce week-end :", stop: "Se désabonner : dans ton compte, sous Réglages.", byNote: "Ta publication n'a pas été publiée" },
  it: { codeSubj: "Il tuo codice FamilyMap", code: (c: string) => `<p>Il tuo codice di accesso:</p><p style="font-size:28px;font-weight:800;letter-spacing:4px">${c}</p><p>Vale 10 minuti. Non l'hai richiesto? Ignora semplicemente questa e-mail.</p>`,
    remSubj: (t: string) => `Presto: ${t}`, rem: "Una data della tua lista si avvicina:", msgSubj: "Nuovo messaggio su FamilyMap", msg: "Hai un nuovo messaggio da un'altra famiglia:", open: "Apri su FamilyMap",
    weekSubj: "Idee per il fine settimana", week: "Adatte ai tuoi figli e alla tua regione questo fine settimana:", stop: "Disiscriversi: nel tuo account, sotto Impostazioni.", byNote: "Il tuo contributo non è stato pubblicato" },
  en: { codeSubj: "Your FamilyMap code", code: (c: string) => `<p>Your sign-in code:</p><p style="font-size:28px;font-weight:800;letter-spacing:4px">${c}</p><p>It is valid for 10 minutes. Didn't ask for it? Just ignore this email.</p>`,
    remSubj: (t: string) => `Coming up: ${t}`, rem: "A date from your list is coming up:", msgSubj: "New message on FamilyMap", msg: "You have a new message from another family:", open: "Open on FamilyMap",
    weekSubj: "Ideas for the weekend", week: "Matching your children and your region this weekend:", stop: "Unsubscribe: in your account under Settings.", byNote: "Your post was not published" },
} as const;

// ---------- Sitzung ----------
async function account(sb: any, req: Request) {
  const tok = req.headers.get("x-fm-session") ?? "";
  if (!/^[0-9a-f]{64}$/.test(tok)) return null;
  const { data: s } = await sb.from("sessions").select("id,account_id,expires_at,last_seen_at").eq("token_hash", await sha(tok)).maybeSingle();
  if (!s || new Date(s.expires_at) < new Date()) return null;
  const { data: a } = await sb.from("accounts").select("*").eq("id", s.account_id).maybeSingle();
  if (!a || a.status !== "active") return null;
  if (!s.last_seen_at || Date.now() - new Date(s.last_seen_at).getTime() > 3600e3) await sb.from("sessions").update({ last_seen_at: new Date().toISOString() }).eq("id", s.id);
  return { ...a, session_id: s.id };
}
const label = (a: any, lang: Lang) => a.display_name || ({ de: "Familie", fr: "Famille", it: "Famiglia", en: "Family" }[lang] + (a.cantons?.[0] ? ` (${a.cantons[0]})` : ""));

// ---------- Moderation ----------
const URL_RE = /(https?:\/\/|www\.)\S+/i;
const CONTACT_RE = /[^\s@]+@[^\s@]+\.[a-z]{2,}|(\+41|0041|\b0)\s?\d{2}[\s.]?\d{3}[\s.]?\d{2}[\s.]?\d{2}/i;
const MOD_SYSTEM = `You moderate a Swiss community platform where parents exchange with other parents (FamilyMap: family outings, a swap market for children's things, family meetups, theme/region groups, parents' stories about their own outings, online talk circles between parents on parenting topics). Texts are German, French, Italian or English.
Decide for one text:
- "allow": normal parent exchange, also short, informal or critical but polite.
- "block": spam, scams or phishing, commercial advertising by businesses (private selling of used children's items IS allowed in the market), insults, harassment, hate, discrimination, violence, sexual content, anything sexualising minors, drugs/weapons/alcohol/tobacco sales, offering childcare or contact with other people's children by strangers, asking for photos of children, identifying details of a child (full name together with school, address or photos), medical claims that endanger children.
- "review": unclear cases a human should look at, e.g. external links, possibly commercial, adults wanting to meet children, contact details in a public post.
Parenting worries (e.g. a difficult teenager, sleep, school stress) are welcome topics: allow them, do not block. Be lenient with ordinary parent talk. reason: one short sentence in the language of the text, addressed to the author, only for block/review.`;
const MOD_SCHEMA = { type: "object", additionalProperties: false, required: ["decision", "reason", "categories"],
  properties: { decision: { type: "string", enum: ["allow", "review", "block"] }, reason: { type: "string" }, categories: { type: "array", items: { type: "string" } } } };

async function moderate(sb: any, where: "post" | "message", textIn: string): Promise<{ decision: "allow" | "review" | "block"; reason: string; categories: string[]; by: string }> {
  // öffentliche Beiträge: Kontaktdaten gehören in die Nachrichten, nicht ins Inserat
  if (where === "post" && CONTACT_RE.test(textIn)) return { decision: "block", reason: "contact_details", categories: ["contact"], by: "rule" };
  const ai = makeAI(sb, "kinderagenda-account");
  if (!ai) return { decision: "review", reason: "", categories: [], by: "no_ai" };
  try {
    const r = await ai.json<any>({ tier: "light", system: MOD_SYSTEM, user: `Kind: ${where === "post" ? "public post" : "private message between two parents"}\n\n${textIn}`, schema: MOD_SCHEMA, maxTokens: 300 });
    if (!r) return { decision: "review", reason: "", categories: ["refusal"], by: "ai" };
    if (r.decision === "allow" && URL_RE.test(textIn) && where === "post") r.decision = "review";
    return { ...r, by: "ai" };
  } catch (e) {
    console.error("moderation", e);
    return { decision: "review", reason: "", categories: [e instanceof BudgetExceeded ? "budget" : "error"], by: "error" };
  }
}
async function askHuman(sb: any, table: "posts" | "messages" | "stories", id: string, what: string, body: string, why: string) {
  const link = async (d: string) => `${FN_URL()}?mod=${table}:${id}&decision=${d}&sig=${await sign(sb, `mod:${table}:${id}:${d}`)}`;
  await notifyCentral({
    type: "info", title: `FamilyMap: ${what} prüfen`, message: `${what}: «${body.slice(0, 300)}»${why ? ` – KI: ${why}` : ""}. Freigabe per Link in der Mail.`,
    metadata: { project: "familymap", table, id },
    html: `<p><b>${esc(what)}</b></p><blockquote>${esc(body)}</blockquote>${why ? `<p>KI: ${esc(why)}</p>` : ""}
      <p><a href="${await link("approve")}">Freigeben</a> &nbsp; <a href="${await link("reject")}">Ablehnen</a></p>`,
  });
}

// ---------- Hilfen ----------
async function rateCount(sb: any, table: string, col: string, val: string, sinceMs: number, extra?: (q: any) => any) {
  let q = sb.from(table).select("*", { count: "exact", head: true }).eq(col, val).gte("created_at", new Date(Date.now() - sinceMs).toISOString());
  if (extra) q = extra(q);
  const { count } = await q;
  return count ?? 0;
}
const ITEM_TABLE: Record<string, string> = { event: "events", attraction: "attractions", hike: "hikes" };
async function itemBySlug(sb: any, kind: string, slug: string) {
  const t = ITEM_TABLE[kind];
  if (!t || !/^[a-z0-9-]{1,120}$/.test(slug)) return null;
  const { data } = await sb.from(t).select(kind === "event" ? "id,title,starts_at,ends_at,venue_name,locality" : "id,name").eq("slug", slug).eq("status", "published").maybeSingle();
  return data ? { ...data, title: data.title ?? data.name } : null;
}
function childAges(a: any) {
  const y = new Date().getFullYear();
  return (a.child_birth_years ?? []).map((b: number) => y - b).filter((n: number) => n >= 0 && n <= 18);
}

// ---------- Aktionen ----------
async function requestCode(sb: any, req: Request, b: any) {
  if (b.website2) return json({ ok: true });
  const email = str(b.email, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail("email", 422);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const ipHash = await sha(`kinderagenda-account:${ip}`);
  const [perMail, perIp] = await Promise.all([
    rateCount(sb, "login_codes", "email", email, 15 * 60e3),
    rateCount(sb, "login_codes", "ip_hash", ipHash, 3600e3),
  ]);
  if (perMail >= 3 || perIp >= 20) return fail("rate_limit", 429);
  const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
  const { error } = await sb.from("login_codes").insert({ id: uuid(), email, code_hash: await sha(`${email}:${code}:${await cronSecret(sb)}`), ip_hash: ipHash, expires_at: new Date(Date.now() + 10 * 60e3).toISOString() });
  if (error) { console.error(error); return fail("server", 500); }
  const lang = asLang(b.lang);
  try { await mail(email, M[lang].codeSubj, M[lang].code(code)); }
  catch (e) { console.error(e); return fail("mail", 502); }
  return json({ ok: true });
}

async function verifyCode(sb: any, b: any) {
  const email = str(b.email, 120).toLowerCase();
  const code = str(b.code, 6);
  if (!/^\d{6}$/.test(code)) return fail("code", 422);
  const { data: c } = await sb.from("login_codes").select("id,code_hash,attempts,expires_at").eq("email", email).is("used_at", null)
    .gte("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!c || c.attempts >= 5) return fail("code", 422);
  if (c.code_hash !== await sha(`${email}:${code}:${await cronSecret(sb)}`)) {
    await sb.from("login_codes").update({ attempts: c.attempts + 1 }).eq("id", c.id);
    return fail("code", 422);
  }
  const { data: used } = await sb.from("login_codes").update({ used_at: new Date().toISOString() }).eq("id", c.id).is("used_at", null).select("id");
  if (!used?.length) return fail("code", 422);

  let { data: a } = await sb.from("accounts").select("id,status").eq("email", email).maybeSingle();
  if (!a) {
    const id = uuid();
    const { error } = await sb.from("accounts").insert({ id, email, lang: asLang(b.lang), ical_token: hex(24) });
    if (error) { console.error(error); return fail("server", 500); }
    a = { id, status: "active" };
  }
  if (a.status !== "active") return fail("blocked", 403);
  const token = hex(32);
  await sb.from("sessions").insert({ id: uuid(), account_id: a.id, token_hash: await sha(token), expires_at: new Date(Date.now() + 90 * 864e5).toISOString() });
  await sb.from("accounts").update({ last_login_at: new Date().toISOString() }).eq("id", a.id);
  return json({ ok: true, token });
}

async function me(sb: any, a: any, f: Record<string, boolean>) {
  const [fav, going, groups, unread] = await Promise.all([
    f.watchlist ? sb.from("favorites").select("kind,item_id,title,url,created_at").eq("account_id", a.id).order("created_at", { ascending: false }) : { data: [] },
    f.going ? sb.from("going").select("event_id,show_name").eq("account_id", a.id) : { data: [] },
    f.groups ? sb.from("group_members").select("group_id").eq("account_id", a.id) : { data: [] },
    f.messages ? sb.from("messages").select("id", { count: "exact", head: true }).eq("to_account", a.id).eq("status", "sent").is("read_at", null) : { count: 0 },
  ]);
  // Termine der gemerkten Events für die Anzeige
  const evIds = (fav.data ?? []).filter((x: any) => x.kind === "event").map((x: any) => x.item_id);
  const { data: evs } = evIds.length ? await sb.from("events").select("id,starts_at").in("id", evIds) : { data: [] };
  const when = new Map((evs ?? []).map((e: any) => [e.id, e.starts_at]));
  return json({
    ok: true, flags: f,
    account: { display_name: a.display_name, cantons: a.cantons, child_birth_years: a.child_birth_years, lang: a.lang, weekly_mail: a.weekly_mail, email: a.email,
      ical_url: f.watchlist ? `${FN_URL()}?ical=${a.ical_token}` : null },
    favorites: (fav.data ?? []).map((x: any) => ({ ...x, starts_at: when.get(x.item_id) ?? null })),
    going: (going.data ?? []).map((x: any) => x.event_id),
    groups: (groups.data ?? []).map((x: any) => x.group_id),
    unread: unread.count ?? 0,
  });
}

async function updateProfile(sb: any, a: any, b: any) {
  const y = new Date().getFullYear();
  const patch: Record<string, unknown> = {};
  if ("display_name" in b) {
    const n = str(b.display_name, 40);
    if (n && CONTACT_RE.test(n)) return fail("display_name", 422);
    patch.display_name = n || null;
  }
  if (Array.isArray(b.cantons)) patch.cantons = [...new Set(b.cantons.filter((c: string) => CANTONS.includes(c)))].slice(0, 3);
  if (Array.isArray(b.child_birth_years)) patch.child_birth_years = b.child_birth_years.map(Number).filter((n: number) => Number.isInteger(n) && n >= y - 18 && n <= y + 1).sort().slice(0, 8);
  if ("lang" in b) patch.lang = asLang(b.lang);
  if ("weekly_mail" in b) { patch.weekly_mail = b.weekly_mail === true; if (b.weekly_mail === true && !a.weekly_mail) patch.weekly_mail_consent_at = new Date().toISOString(); }
  const { error } = await sb.from("accounts").update(patch).eq("id", a.id);
  if (error) { console.error(error); return fail("server", 500); }
  return json({ ok: true });
}

async function deleteAccount(sb: any, a: any) {
  // alles hängt per ON DELETE CASCADE am Konto: Sitzungen, Merkliste, Beiträge, Nachrichten
  const { error } = await sb.from("accounts").delete().eq("id", a.id);
  if (error) { console.error(error); return fail("server", 500); }
  await sb.from("login_codes").delete().eq("email", a.email);
  return json({ ok: true });
}

async function favorite(sb: any, a: any, b: any) {
  const kind = String(b.kind ?? "");
  const item = await itemBySlug(sb, kind, String(b.slug ?? ""));
  if (!item) return fail("item", 404);
  if (b.on === false) { await sb.from("favorites").delete().eq("account_id", a.id).eq("kind", kind).eq("item_id", item.id); return json({ ok: true, on: false }); }
  const url = String(b.url ?? "");
  if (!/^\/[a-z0-9/_-]{1,200}$/.test(url)) return fail("url", 422);
  const { count } = await sb.from("favorites").select("*", { count: "exact", head: true }).eq("account_id", a.id);
  if ((count ?? 0) >= 300) return fail("limit", 429);
  await sb.from("favorites").upsert({ account_id: a.id, kind, item_id: item.id, title: String(item.title).slice(0, 200), url }, { onConflict: "account_id,kind,item_id", ignoreDuplicates: true });
  return json({ ok: true, on: true });
}

async function eventSocial(sb: any, a: any | null, b: any, f: Record<string, boolean>) {
  const item = await itemBySlug(sb, "event", String(b.slug ?? ""));
  if (!item) return fail("item", 404);
  const out: Record<string, unknown> = { ok: true, flags: f };
  if (f.going) {
    const { data } = await sb.from("going").select("account_id,show_name").eq("event_id", item.id);
    const rows = data ?? [];
    out.going = rows.length;
    out.me_going = !!a && rows.some((r: any) => r.account_id === a.id);
    if (a && rows.length) {
      const ids = rows.filter((r: any) => r.show_name).map((r: any) => r.account_id).slice(0, 30);
      const { data: names } = ids.length ? await sb.from("accounts").select("display_name,cantons").in("id", ids) : { data: [] };
      out.names = (names ?? []).map((n: any) => label(n, asLang(b.lang)));
    }
  }
  if (a && f.watchlist) {
    const { data } = await sb.from("favorites").select("item_id").eq("account_id", a.id).eq("kind", "event").eq("item_id", item.id).maybeSingle();
    out.me_fav = !!data;
  }
  return json(out);
}

async function setGoing(sb: any, a: any, b: any) {
  const item = await itemBySlug(sb, "event", String(b.slug ?? ""));
  if (!item) return fail("item", 404);
  if (b.on === false) await sb.from("going").delete().eq("account_id", a.id).eq("event_id", item.id);
  else await sb.from("going").upsert({ account_id: a.id, event_id: item.id, show_name: b.show_name === true }, { onConflict: "account_id,event_id" });
  return json({ ok: true });
}

async function createPost(sb: any, a: any, b: any, f: Record<string, boolean>) {
  const kind = String(b.kind);
  if (!(kind === "market" && f.market) && !(kind === "family_event" && f.family_events) && !(kind === "group" && f.groups) && !(kind === "talk" && f.talks)) return fail("disabled", 403);
  if (await rateCount(sb, "posts", "account_id", a.id, 864e5) >= 5) return fail("rate_limit", 429);
  const title = str(b.title, 100), body = str(b.body, 1500);
  if (title.length < 3 || body.length < 10) return fail("text", 422);
  const row: Record<string, unknown> = { id: uuid(), account_id: a.id, kind, title, body, canton: CANTONS.includes(b.canton) ? b.canton : null };
  if (kind === "group") {
    const { data: g } = await sb.from("groups").select("id").eq("slug", String(b.group ?? "")).eq("active", true).maybeSingle();
    if (!g) return fail("group", 404);
    const { data: m } = await sb.from("group_members").select("group_id").eq("group_id", g.id).eq("account_id", a.id).maybeSingle();
    if (!m) return fail("not_member", 403);
    row.group_id = g.id;
  } else if (!row.canton && kind !== "talk") return fail("canton", 422);
  if (kind === "market") {
    row.market_type = ["give", "swap", "sell", "wanted"].includes(b.market_type) ? b.market_type : null;
    if (!row.market_type) return fail("market_type", 422);
    const p = b.price_chf === "" || b.price_chf == null ? null : Number(b.price_chf);
    if (p != null && (!Number.isFinite(p) || p < 0 || p > 5000)) return fail("price", 422);
    row.price_chf = row.market_type === "sell" ? p : null;
    row.expires_at = new Date(Date.now() + 60 * 864e5).toISOString();
  }
  if (kind === "family_event") {
    const s = new Date(String(b.starts_at ?? ""));
    if (isNaN(+s) || +s < Date.now() || +s > Date.now() + 365 * 864e5) return fail("starts_at", 422);
    row.starts_at = s.toISOString();
    row.place = str(b.place, 120) || null;
    if (!row.place) return fail("place", 422);
    row.expires_at = new Date(+s + 864e5).toISOString();
  }
  if (kind === "talk") {
    // Online-Gesprächsrunde: frühestens in 1 Stunde, Raum bei Jitsi mit zufälligem Namen (nicht erratbar)
    const s = new Date(String(b.starts_at ?? ""));
    if (isNaN(+s) || +s < Date.now() + 3600e3 || +s > Date.now() + 180 * 864e5) return fail("starts_at", 422);
    row.starts_at = s.toISOString();
    row.room_url = `https://meet.jit.si/FamilyMap-${hex(12)}`;
    row.max_participants = 12;
    row.expires_at = new Date(+s + 3 * 3600e3).toISOString();
  }
  const mod = await moderate(sb, "post", `${title}\n\n${body}${row.place ? `\n\nOrt: ${row.place}` : ""}`);
  row.status = mod.decision === "allow" ? "published" : mod.decision === "block" ? "rejected" : "review";
  row.moderation = { ...mod, at: new Date().toISOString() };
  const { error } = await sb.from("posts").insert(row);
  if (error) { console.error(error); return fail("server", 500); }
  if (row.status === "review") await askHuman(sb, "posts", row.id as string, { market: "Tauschbörse", family_event: "Familien-Treffen", group: "Gruppenbeitrag", talk: "Gesprächsrunde" }[kind]!, `${title}\n${body}`, mod.reason);
  return json({ ok: true, status: row.status, reason: mod.decision === "block" ? mod.reason : null });
}

async function listPosts(sb: any, a: any, b: any, f: Record<string, boolean>) {
  const kind = String(b.kind);
  if (!(kind === "market" && f.market) && !(kind === "family_event" && f.family_events) && !(kind === "group" && f.groups) && !(kind === "talk" && f.talks)) return fail("disabled", 403);
  const now = new Date().toISOString();
  const timed = kind === "family_event" || kind === "talk";
  let q = sb.from("posts").select("id,account_id,kind,title,body,canton,market_type,price_chf,starts_at,place,created_at,status,room_url,max_participants")
    .eq("kind", kind).or(`expires_at.is.null,expires_at.gt.${now}`).order(timed ? "starts_at" : "created_at", { ascending: timed }).limit(100);
  if (b.mine) q = q.eq("account_id", a.id).neq("status", "removed");
  else q = q.eq("status", "published");
  if (kind === "group") {
    const { data: g } = await sb.from("groups").select("id").eq("slug", String(b.group ?? "")).maybeSingle();
    if (!g) return fail("group", 404);
    const { data: m } = await sb.from("group_members").select("group_id").eq("group_id", g.id).eq("account_id", a.id).maybeSingle();
    if (!m) return fail("not_member", 403);
    q = q.eq("group_id", g.id);
  } else if (CANTONS.includes(b.canton)) q = q.eq("canton", b.canton);
  const { data } = await q;
  const ids = [...new Set((data ?? []).map((p: any) => p.account_id))];
  const { data: authors } = ids.length ? await sb.from("accounts").select("id,display_name,cantons").in("id", ids) : { data: [] };
  const by = new Map((authors ?? []).map((x: any) => [x.id, x]));
  const lang = asLang(b.lang);
  // Gesprächsrunden: Teilnehmerzahl; den Raum-Link nur für Angemeldete der Runde, ab 15 Min. vor Beginn
  const talkIds = kind === "talk" ? (data ?? []).map((p: any) => p.id) : [];
  const { data: parts } = talkIds.length ? await sb.from("talk_participants").select("post_id,account_id").in("post_id", talkIds) : { data: [] };
  return json({ ok: true, posts: (data ?? []).map(({ account_id, room_url, max_participants, ...p }: any) => {
    const out: Record<string, unknown> = { ...p, author: label(by.get(account_id) ?? {}, lang), mine: account_id === a.id };
    if (kind === "talk") {
      const ps = (parts ?? []).filter((x: any) => x.post_id === p.id);
      const joined = account_id === a.id || ps.some((x: any) => x.account_id === a.id);
      out.participants = ps.length + 1;
      out.max_participants = max_participants;
      out.joined = joined;
      out.room_url = joined && Date.now() >= new Date(p.starts_at).getTime() - 15 * 60e3 ? room_url : null;
    }
    return out;
  }) });
}

async function removePost(sb: any, a: any, b: any) {
  await sb.from("posts").update({ status: "removed" }).eq("id", String(b.id)).eq("account_id", a.id);
  return json({ ok: true });
}

async function report(sb: any, a: any, b: any) {
  const postId = typeof b.post_id === "string" ? b.post_id : null, msgId = typeof b.message_id === "string" ? b.message_id : null;
  if (!postId && !msgId) return fail("target", 422);
  const reason = str(b.reason, 300) || null;
  await sb.from("reports").insert({ id: uuid(), account_id: a.id, post_id: postId, message_id: msgId, reason });
  if (postId) {
    // gemeldet = sofort ausgeblendet, bis ein Mensch entscheidet
    const { data: p } = await sb.from("posts").update({ status: "review" }).eq("id", postId).eq("status", "published").select("id,title,body");
    if (p?.length) await askHuman(sb, "posts", postId, "Gemeldeter Beitrag", `${p[0].title}\n${p[0].body}`, reason ?? "");
  } else if (msgId) {
    const { data: m } = await sb.from("messages").select("id,body,from_account").eq("id", msgId).eq("to_account", a.id).maybeSingle();
    if (m) await notifyCentral({ type: "info", title: "FamilyMap: Nachricht gemeldet", message: `«${m.body.slice(0, 300)}» – Grund: ${reason ?? "–"}. Absender-Konto ${m.from_account}`,
      metadata: { project: "familymap", message_id: msgId, from_account: m.from_account }, html: `<blockquote>${esc(m.body)}</blockquote><p>Grund: ${esc(reason ?? "–")}</p><p>Absender-Konto: ${esc(m.from_account)} (sperren: accounts.status = 'blocked')</p>` });
  }
  return json({ ok: true });
}

async function sendMessage(sb: any, a: any, b: any) {
  const body = str(b.body, 1000);
  if (body.length < 2) return fail("text", 422);
  if (await rateCount(sb, "messages", "from_account", a.id, 864e5) >= 20) return fail("rate_limit", 429);
  let to: string | null = null, postId: string | null = null;
  if (typeof b.post_id === "string") {
    const { data: p } = await sb.from("posts").select("id,account_id").eq("id", b.post_id).eq("status", "published").maybeSingle();
    if (!p) return fail("post", 404);
    to = p.account_id; postId = p.id;
  } else if (typeof b.reply_to === "string") {
    // nur antworten, wenn die andere Familie zuerst geschrieben hat – keine kalten Nachrichten
    const { data: m } = await sb.from("messages").select("from_account,post_id").eq("id", b.reply_to).eq("to_account", a.id).maybeSingle();
    if (!m) return fail("thread", 404);
    to = m.from_account; postId = m.post_id;
  }
  if (!to || to === a.id) return fail("to", 422);
  const mod = await moderate(sb, "message", body);
  const id = uuid();
  const status = mod.decision === "allow" ? "sent" : mod.decision === "block" ? "rejected" : "review";
  const { error } = await sb.from("messages").insert({ id, post_id: postId, from_account: a.id, to_account: to, body, status, moderation: { ...mod, at: new Date().toISOString() } });
  if (error) { console.error(error); return fail("server", 500); }
  if (status === "sent") await notifyRecipient(sb, to, body);
  if (status === "review") await askHuman(sb, "messages", id, "Nachricht zwischen Eltern", body, mod.reason);
  return json({ ok: true, status, reason: status === "rejected" ? mod.reason : null });
}
async function notifyRecipient(sb: any, to: string, body: string) {
  const { data: r } = await sb.from("accounts").select("email,lang").eq("id", to).maybeSingle();
  if (!r) return;
  const L = asLang(r.lang);
  try { await mail(r.email, M[L].msgSubj, `<p>${M[L].msg}</p><blockquote style="border-left:3px solid #ffc53d;margin:0;padding:4px 12px">${esc(body.slice(0, 400))}</blockquote><p><a href="${SITE}${ACCOUNT_PATH[L]}#nachrichten">${M[L].open}</a></p>`); }
  catch (e) { console.error("notifyRecipient", e); }
}

async function listMessages(sb: any, a: any, b: any) {
  const { data } = await sb.from("messages").select("id,post_id,from_account,to_account,body,status,created_at,read_at")
    .or(`from_account.eq.${a.id},to_account.eq.${a.id}`).in("status", ["sent", "review", "rejected"]).order("created_at", { ascending: false }).limit(200);
  const rows = (data ?? []).filter((m: any) => m.status === "sent" || m.from_account === a.id);
  const others = [...new Set(rows.map((m: any) => (m.from_account === a.id ? m.to_account : m.from_account)))];
  const posts = [...new Set(rows.map((m: any) => m.post_id).filter(Boolean))];
  const [{ data: acc }, { data: ps }] = await Promise.all([
    others.length ? sb.from("accounts").select("id,display_name,cantons").in("id", others) : { data: [] },
    posts.length ? sb.from("posts").select("id,title").in("id", posts) : { data: [] },
  ]);
  const name = new Map((acc ?? []).map((x: any) => [x.id, label(x, asLang(b.lang))]));
  const title = new Map((ps ?? []).map((x: any) => [x.id, x.title]));
  await sb.from("messages").update({ read_at: new Date().toISOString() }).eq("to_account", a.id).eq("status", "sent").is("read_at", null);
  return json({ ok: true, messages: rows.map((m: any) => {
    const mine = m.from_account === a.id;
    return { id: m.id, mine, other: name.get(mine ? m.to_account : m.from_account) ?? "–", thread: mine ? m.to_account.slice(0, 8) : m.from_account.slice(0, 8),
      post: m.post_id ? title.get(m.post_id) ?? null : null, body: m.body, status: m.status, created_at: m.created_at, unread: !mine && !m.read_at };
  }) });
}

async function listGroups(sb: any, a: any, b: any) {
  const lang = asLang(b.lang);
  const [{ data: gs }, { data: mine }, { data: members }] = await Promise.all([
    sb.from("groups").select("id,slug,kind,canton,name_de,name_fr,name_it,name_en").eq("active", true).order("kind").order("name_de"),
    sb.from("group_members").select("group_id").eq("account_id", a.id),
    sb.from("group_members").select("group_id"),
  ]);
  const count = new Map<string, number>();
  for (const m of members ?? []) count.set(m.group_id, (count.get(m.group_id) ?? 0) + 1);
  const my = new Set((mine ?? []).map((m: any) => m.group_id));
  return json({ ok: true, groups: (gs ?? []).map((g: any) => ({ slug: g.slug, kind: g.kind, canton: g.canton, name: g[`name_${lang}`] ?? g.name_de, members: count.get(g.id) ?? 0, member: my.has(g.id) })) });
}
async function joinGroup(sb: any, a: any, b: any) {
  const { data: g } = await sb.from("groups").select("id").eq("slug", String(b.group ?? "")).eq("active", true).maybeSingle();
  if (!g) return fail("group", 404);
  if (b.on === false) await sb.from("group_members").delete().eq("group_id", g.id).eq("account_id", a.id);
  else await sb.from("group_members").upsert({ group_id: g.id, account_id: a.id }, { onConflict: "group_id,account_id", ignoreDuplicates: true });
  return json({ ok: true });
}

// ---------- Kalender-Abo ----------
async function ical(sb: any, token: string) {
  const f = await flags(sb);
  if (!f.watchlist || !/^[0-9a-f]{48}$/.test(token)) return text("Not found", 404);
  const { data: a } = await sb.from("accounts").select("id,lang").eq("ical_token", token).eq("status", "active").maybeSingle();
  if (!a) return text("Not found", 404);
  const { data: fav } = await sb.from("favorites").select("item_id,url,title").eq("account_id", a.id).eq("kind", "event");
  const ids = (fav ?? []).map((x: any) => x.item_id);
  const { data: evs } = ids.length ? await sb.from("events").select("id,title,starts_at,ends_at,all_day,venue_name,locality").in("id", ids).gte("starts_at", new Date(Date.now() - 30 * 864e5).toISOString()) : { data: [] };
  const url = new Map((fav ?? []).map((x: any) => [x.item_id, x.url]));
  const icsEsc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  const dt = (d: string) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const day = (d: string) => new Date(d).toLocaleDateString("sv-SE", { timeZone: "Europe/Zurich" }).replace(/-/g, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//FamilyMap//Merkliste//DE", "CALSCALE:GREGORIAN", "X-WR-CALNAME:FamilyMap", "REFRESH-INTERVAL;VALUE=DURATION:PT12H"];
  for (const e of evs ?? []) {
    lines.push("BEGIN:VEVENT", `UID:${e.id}@familymap.ch`, `DTSTAMP:${dt(new Date().toISOString())}`);
    if (e.all_day) { lines.push(`DTSTART;VALUE=DATE:${day(e.starts_at)}`); }
    else { lines.push(`DTSTART:${dt(e.starts_at)}`); if (e.ends_at) lines.push(`DTEND:${dt(e.ends_at)}`); }
    lines.push(`SUMMARY:${icsEsc(e.title)}`);
    const loc = [e.venue_name, e.locality].filter(Boolean).join(", ");
    if (loc) lines.push(`LOCATION:${icsEsc(loc)}`);
    lines.push(`URL:${SITE}${url.get(e.id) ?? ""}`, "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return new Response(lines.join("\r\n"), { headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "max-age=3600" } });
}

// ---------- Admin: Freigaben und Schalter per signiertem Link ----------
async function joinTalk(sb: any, a: any, b: any) {
  const { data: p } = await sb.from("posts").select("id,account_id,starts_at,max_participants,status").eq("id", String(b.id ?? "")).eq("kind", "talk").maybeSingle();
  if (!p || p.status !== "published") return fail("post", 404);
  if (b.on === false) { await sb.from("talk_participants").delete().eq("post_id", p.id).eq("account_id", a.id); return json({ ok: true }); }
  if (p.account_id === a.id) return json({ ok: true });
  const { count } = await sb.from("talk_participants").select("*", { count: "exact", head: true }).eq("post_id", p.id);
  if ((count ?? 0) + 1 >= (p.max_participants ?? 12)) return fail("full", 409);
  await sb.from("talk_participants").upsert({ post_id: p.id, account_id: a.id }, { onConflict: "post_id,account_id", ignoreDuplicates: true });
  return json({ ok: true });
}

// ---------- Eltern-Berichte ----------
const slugify = (t: string) => t.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
async function createStory(sb: any, a: any, b: any) {
  if (await rateCount(sb, "stories", "account_id", a.id, 7 * 864e5) >= 3) return fail("rate_limit", 429);
  const title = str(b.title, 120), body = str(b.body, 12000);
  if (title.length < 8) return fail("title", 422);
  if (body.split(/\s+/).filter(Boolean).length < 250) return fail("too_short", 422);
  const lang = asLang(b.lang);
  let attraction_id = null, hike_id = null, canton = CANTONS.includes(b.canton) ? b.canton : null;
  if (b.item_kind && b.item_slug) {
    const t = b.item_kind === "hike" ? "hikes" : "attractions";
    const { data: it } = await sb.from(t).select("id,canton").eq("slug", String(b.item_slug)).eq("status", "published").maybeSingle();
    if (it) { if (t === "hikes") hike_id = it.id; else attraction_id = it.id; canton = canton ?? it.canton; }
  }
  const mod = await moderate(sb, "post", `${title}\n\n${body}`);
  const id = uuid();
  const status = mod.decision === "block" ? "rejected" : "review"; // Berichte nie automatisch veröffentlichen
  const { error } = await sb.from("stories").insert({ id, slug: `${slugify(title) || "bericht"}-${hex(3)}`, account_id: a.id, lang, title, body, canton,
    attraction_id, hike_id, author_label: label(a, lang), status, moderation: { ...mod, at: new Date().toISOString() } });
  if (error) { console.error(error); return fail("server", 500); }
  if (status === "review") {
    const year = new Date().getFullYear();
    const { count } = await sb.from("stories").select("*", { count: "exact", head: true }).eq("account_id", a.id).neq("reward_status", "none").gte("published_at", `${year}-01-01`);
    const words = body.split(/\s+/).filter(Boolean).length;
    await askHuman(sb, "stories", id, `Eltern-Bericht (${words} Wörter${count ? "" : ", erster dieses Jahr → Gutschein fällig"})`, `${title}\n\n${body}`,
      `KI: ${mod.decision}${mod.reason ? ` – ${mod.reason}` : ""}`);
  }
  return json({ ok: true, status, reason: status === "rejected" ? mod.reason : null });
}
async function myStories(sb: any, a: any) {
  const { data } = await sb.from("stories").select("id,slug,lang,title,status,reward_status,created_at,published_at").eq("account_id", a.id).neq("status", "removed").order("created_at", { ascending: false });
  return json({ ok: true, stories: data ?? [] });
}
async function approveStory(sb: any, id: string) {
  const { data: st } = await sb.from("stories").select("id,account_id,lang,slug,title").eq("id", id).eq("status", "review").maybeSingle();
  if (!st) return text("Schon entschieden.");
  const { data: a } = await sb.from("accounts").select("display_name,cantons,email,lang").eq("id", st.account_id).maybeSingle();
  const year = new Date().getFullYear();
  const { count } = await sb.from("stories").select("*", { count: "exact", head: true }).eq("account_id", st.account_id).neq("reward_status", "none").gte("published_at", `${year}-01-01`);
  const reward = (count ?? 0) === 0 ? "due" : "none";
  const { data: upd } = await sb.from("stories").update({ status: "published", published_at: new Date().toISOString(), reward_status: reward, author_label: label(a ?? {}, asLang(st.lang)) })
    .eq("id", id).eq("status", "review").select("id");
  if (!upd?.length) return text("Schon entschieden.");
  if (a) {
    const L = asLang(a.lang);
    const S = { de: ["Dein Bericht ist freigegeben", "Danke! Dein Bericht erscheint mit dem nächsten Update der Website (spätestens morgen früh).", "Als Dankeschön bekommst du einen Gutschein von 30 % für das Family Hostel – wir schicken ihn dir in den nächsten Tagen."],
      fr: ["Ton récit est validé", "Merci ! Ton récit paraît avec la prochaine mise à jour du site (au plus tard demain matin).", "En remerciement, tu reçois un bon de 30 % pour le Family Hostel – nous te l'envoyons dans les prochains jours."],
      it: ["Il tuo racconto è stato approvato", "Grazie! Il tuo racconto appare con il prossimo aggiornamento del sito (al più tardi domattina).", "Per ringraziarti ricevi un buono del 30 % per il Family Hostel – te lo inviamo nei prossimi giorni."],
      en: ["Your story has been approved", "Thank you! Your story goes live with the next site update (by tomorrow morning at the latest).", "As a thank-you you'll get a 30 % voucher for the Family Hostel – we'll send it in the next few days."] }[L];
    try { await mail(a.email, S[0], `<p>${S[1]}</p><p><b>${esc(st.title)}</b></p>${reward === "due" ? `<p>${S[2]}</p>` : ""}`); } catch (e) { console.error("story mail", e); }
  }
  if (reward === "due") await notifyCentral({ type: "info", title: "FamilyMap: Gutschein fällig (Eltern-Bericht)",
    message: `Bericht «${st.title}» freigegeben. Gutschein 30 % Family Hostel an das Konto ${st.account_id} schicken (von Hand, bis das Rabattprogramm im Hub bestätigt ist), danach stories.reward_status = 'sent'.`,
    metadata: { project: "familymap", story_id: id, account_id: st.account_id },
    html: `<p>Bericht <b>${esc(st.title)}</b> freigegeben.</p><p>Gutschein 30 % Family Hostel fällig – E-Mail: ${esc(a?.email ?? "–")}.</p><p>Danach: <code>update kinderagenda.stories set reward_status = 'sent' where id = '${id}'</code></p>` });
  return text("Bericht freigegeben. Er erscheint beim nächsten Neubau der Website.");
}

async function decide(sb: any, url: URL) {
  const [table, id] = String(url.searchParams.get("mod")).split(":");
  const d = url.searchParams.get("decision");
  if (!["posts", "messages", "stories"].includes(table) || !/^[0-9a-f-]{36}$/.test(id ?? "") || !["approve", "reject"].includes(d ?? "")) return text("Ungültiger Link.", 400);
  if (url.searchParams.get("sig") !== await sign(sb, `mod:${table}:${id}:${d}`)) return text("Ungültiger Link.", 403);
  if (table === "stories") {
    if (d === "approve") return await approveStory(sb, id);
    const { data } = await sb.from("stories").update({ status: "rejected" }).eq("id", id).eq("status", "review").select("id");
    return text(data?.length ? "Abgelehnt." : "Schon entschieden.");
  }
  const status = table === "posts" ? (d === "approve" ? "published" : "rejected") : (d === "approve" ? "sent" : "rejected");
  const { data } = await sb.from(table).update({ status }).eq("id", id).eq("status", "review").select(table === "messages" ? "to_account,body" : "id");
  if (!data?.length) return text("Schon entschieden.");
  if (table === "messages" && d === "approve") await notifyRecipient(sb, data[0].to_account, data[0].body);
  return text(d === "approve" ? "Freigegeben." : "Abgelehnt.");
}
async function toggle(sb: any, url: URL) {
  const key = String(url.searchParams.get("flag")), on = url.searchParams.get("on") === "1";
  if (url.searchParams.get("sig") !== await sign(sb, `flag:${key}:${on ? 1 : 0}`)) return text("Ungültiger Link.", 403);
  if (key === "login" && on) {
    const d = await domainStatus();
    if (d.status !== "verified") return text(`Noch nicht möglich: Absender ${DOMAIN} ist bei Resend „${d.status}“. Zuerst die DNS-Einträge setzen.`, 409);
  }
  const { data } = await sb.from("feature_flags").update({ enabled: on, enabled_at: on ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq("key", key).select("label");
  if (!data?.length) return text("Unbekannter Schalter.", 404);
  return text(`${data[0].label}: ${on ? "eingeschaltet" : "ausgeschaltet"}. Wirkt sofort, ohne Neubau der Website.`);
}

// ---------- Zeitplan ----------
function isoWeek(d = new Date()) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return `${t.getUTCFullYear()}-W${Math.ceil(((+t - +y) / 864e5 + 1) / 7)}`;
}
async function cron(sb: any) {
  const f = await flags(sb);
  const out: Record<string, unknown> = {};
  const now = new Date();
  // Aufräumen: abgelaufene Codes und Sitzungen
  await sb.from("login_codes").delete().lt("expires_at", new Date(Date.now() - 864e5).toISOString());
  await sb.from("sessions").delete().lt("expires_at", now.toISOString());

  if (f.reminders) {
    const { data: due } = await sb.from("events").select("id,title,starts_at,venue_name,locality").eq("status", "published")
      .gte("starts_at", new Date(Date.now() + 24 * 3600e3).toISOString()).lte("starts_at", new Date(Date.now() + 72 * 3600e3).toISOString()).limit(1000);
    const ids = (due ?? []).map((e: any) => e.id);
    const { data: favs } = ids.length ? await sb.from("favorites").select("account_id,item_id,url").eq("kind", "event").in("item_id", ids).is("reminded_at", null) : { data: [] };
    let sent = 0;
    for (const fv of favs ?? []) {
      const e = due!.find((x: any) => x.id === fv.item_id);
      const { data: a } = await sb.from("accounts").select("email,lang,status").eq("id", fv.account_id).maybeSingle();
      if (!a || a.status !== "active") continue;
      const L = asLang(a.lang);
      const when = new Date(e.starts_at).toLocaleString({ de: "de-CH", fr: "fr-CH", it: "it-CH", en: "en-GB" }[L], { timeZone: "Europe/Zurich", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
      try {
        await mail(a.email, M[L].remSubj(e.title), `<p>${M[L].rem}</p><p><b>${esc(e.title)}</b><br>${esc(when)}${e.locality ? ` · ${esc(e.locality)}` : ""}</p><p><a href="${SITE}${fv.url}">${M[L].open}</a></p>`);
        await sb.from("favorites").update({ reminded_at: now.toISOString() }).eq("account_id", fv.account_id).eq("kind", "event").eq("item_id", fv.item_id);
        sent++;
      } catch (err) { console.error("reminder", err); }
    }
    out.reminders = sent;
  }

  // Donnerstag: Wochenmail mit Events am kommenden Wochenende (Fr–So), passend zu Kanton und Alter
  if (f.weekly_mail && now.getUTCDay() === 4) {
    const fri = new Date(now); fri.setUTCDate(fri.getUTCDate() + 1); fri.setUTCHours(0, 0, 0, 0);
    const mon = new Date(fri); mon.setUTCDate(mon.getUTCDate() + 3);
    const ref = isoWeek(now);
    const { data: accs } = await sb.from("accounts").select("id,email,lang,cantons,child_birth_years").eq("weekly_mail", true).eq("status", "active");
    let sent = 0;
    for (const a of accs ?? []) {
      if (!a.cantons?.length) continue;
      const { data: done } = await sb.from("mail_log").select("ref").eq("account_id", a.id).eq("kind", "weekly").eq("ref", ref).maybeSingle();
      if (done) continue;
      const { data: evs } = await sb.from("events").select("slug,title,starts_at,locality,age_min,age_max").eq("status", "published").in("canton", a.cantons)
        .gte("starts_at", fri.toISOString()).lt("starts_at", mon.toISOString()).order("starts_at").limit(60);
      const ages = childAges(a);
      const fit = (evs ?? []).filter((e: any) => !ages.length || ages.some((g: number) => (e.age_min == null || g >= e.age_min) && (e.age_max == null || g <= e.age_max)));
      const seen = new Set<string>(); const pick = fit.filter((e: any) => !seen.has(e.title) && seen.add(e.title)).slice(0, 8);
      if (!pick.length) continue;
      const L = asLang(a.lang);
      const fmt = (d: string) => new Date(d).toLocaleString({ de: "de-CH", fr: "fr-CH", it: "it-CH", en: "en-GB" }[L], { timeZone: "Europe/Zurich", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
      try {
        await mail(a.email, M[L].weekSubj, `<p>${M[L].week}</p><ul>${pick.map((e: any) => `<li><a href="${SITE}${PREFIX[L]}/event/${e.slug}">${esc(e.title)}</a> – ${esc(fmt(e.starts_at))}${e.locality ? `, ${esc(e.locality)}` : ""}</li>`).join("")}</ul><p style="color:#5a6680;font-size:13px">${M[L].stop}</p>`);
        await sb.from("mail_log").insert({ account_id: a.id, kind: "weekly", ref });
        sent++;
      } catch (err) { console.error("weekly", err); }
    }
    out.weekly = sent;
  }

  // Montag: Erinnerung an Philipp, solange noch Funktionen ausgeschaltet sind
  if (now.getUTCDay() === 1) {
    const ref = isoWeek(now);
    const { data: done } = await sb.from("admin_log").select("ref").eq("kind", "activation_reminder").eq("ref", ref).maybeSingle();
    const { data: all } = await sb.from("feature_flags").select("key,label,phase,enabled,needs").order("phase").order("key");
    const off = (all ?? []).filter((x: any) => !x.enabled);
    if (!done && off.length) {
      const d = await domainStatus();
      const items = await Promise.all(off.map(async (x: any) => `<li>Phase ${x.phase}: <b>${esc(x.label)}</b> – <a href="${FN_URL()}?flag=${x.key}&on=1&sig=${await sign(sb, `flag:${x.key}:1`)}">einschalten</a></li>`));
      await notifyCentral({
        type: "info", title: `FamilyMap: ${off.length} Eltern-Funktionen noch ausgeschaltet`,
        message: `Absender ${DOMAIN}: ${d.status}. Noch aus: ${off.map((x: any) => x.label).join(", ")}. Einschalten per Link in der Mail.`,
        metadata: { project: "familymap", flags_off: off.map((x: any) => x.key), domain: d.status },
        html: `<p>Eltern-Login und Gemeinschaft sind gebaut, aber noch versteckt.</p>
          <p>Absender <b>${DOMAIN}</b> bei Resend: <b>${esc(d.status)}</b>${d.status === "verified" ? "" : " – zuerst die DNS-Einträge setzen, dann zuerst „Eltern-Login“ einschalten (ohne Login bleibt alles aus)."}</p>
          <ul>${items.join("")}</ul><p>Jeder Link wirkt sofort, ohne Neubau der Website. Diese Erinnerung kommt jeden Montag, bis alles an ist.</p>`,
      });
      await sb.from("admin_log").insert({ kind: "activation_reminder", ref });
      out.admin_reminder = true;
    }
  }
  return json({ ok: true, ...out });
}

async function setupDomain(b: any) {
  let d = await domainStatus();
  if (d.status.startsWith("api")) return json({ ok: false, error: `Resend ${d.status} (Schlüssel darf evtl. keine Domains verwalten)` }, 502);
  if (!d.id) {
    const r = await resend("/domains", { method: "POST", body: JSON.stringify({ name: DOMAIN, region: "eu-west-1" }) });
    if (!r.ok) return json({ ok: false, error: r.body }, 502);
    d = { id: r.body.id, status: r.body.status };
  } else if (b.verify) await resend(`/domains/${d.id}/verify`, { method: "POST" });
  const r = await resend(`/domains/${d.id}`);
  return json({ ok: true, status: r.body?.status ?? d.status, records: r.body?.records ?? [] });
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const sb = db();
  try {
    if (req.method === "GET") {
      if (url.searchParams.has("ical")) return await ical(sb, String(url.searchParams.get("ical")));
      if (url.searchParams.has("mod")) return await decide(sb, url);
      if (url.searchParams.has("flag")) return await toggle(sb, url);
      return json({ ok: true, flags: await flags(sb) });
    }
    if (req.method !== "POST") return fail("method", 405);
    const b = await req.json().catch(() => ({}));
    const action = String(b?.action ?? "");

    if (action === "cron" || action === "resend_domain") {
      if (!req.headers.get("x-cron-secret") || req.headers.get("x-cron-secret") !== await cronSecret(sb)) return fail("forbidden", 403);
      return action === "cron" ? await cron(sb) : await setupDomain(b);
    }

    const f = await flags(sb);
    if (action === "flags") return json({ ok: true, flags: f });
    if (!f.login) return fail("disabled", 403);
    if (action === "request_code") return await requestCode(sb, req, b);
    if (action === "verify_code") return await verifyCode(sb, b);

    const a = await account(sb, req);
    if (action === "event_social") return await eventSocial(sb, a, b, f);
    if (!a) return fail("auth", 401);
    switch (action) {
      case "me": return await me(sb, a, f);
      case "logout": await sb.from("sessions").delete().eq("id", a.session_id); return json({ ok: true });
      case "update_profile": return await updateProfile(sb, a, b);
      case "delete_account": return await deleteAccount(sb, a);
      case "favorite": return f.watchlist ? await favorite(sb, a, b) : fail("disabled", 403);
      case "going": return f.going ? await setGoing(sb, a, b) : fail("disabled", 403);
      case "create_post": return await createPost(sb, a, b, f);
      case "list_posts": return await listPosts(sb, a, b, f);
      case "remove_post": return await removePost(sb, a, b);
      case "report": return await report(sb, a, b);
      case "send_message": return f.messages ? await sendMessage(sb, a, b) : fail("disabled", 403);
      case "list_messages": return f.messages ? await listMessages(sb, a, b) : fail("disabled", 403);
      case "join_talk": return f.talks ? await joinTalk(sb, a, b) : fail("disabled", 403);
      case "create_story": return f.stories ? await createStory(sb, a, b) : fail("disabled", 403);
      case "my_stories": return f.stories ? await myStories(sb, a) : fail("disabled", 403);
      case "list_groups": return f.groups ? await listGroups(sb, a, b) : fail("disabled", 403);
      case "join_group": return f.groups ? await joinGroup(sb, a, b) : fail("disabled", 403);
    }
    return fail("action", 400);
  } catch (e) {
    console.error(e);
    return fail("server", 500);
  }
});
