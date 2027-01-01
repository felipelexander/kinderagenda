// Veranstalter-Mails von familymap.ch über Resend (1.1.2027, Philipp).
//
// Warteschlange: kinderagenda.outreach (eine Zeile pro Ausflugsziel, Adresse von der Website des Anbieters).
// Versandt wird nur, was freigegeben ist (status = 'approved'), höchstens DAILY_CAP in 24 Stunden.
// Antworten gehen an app_settings 'familymap_outreach_reply_to' (Philipps Postfach).
// Jeder Versand landet in Studio → People (social_studio_contacts / _touches, Marke familymap).
//
// POST { action: "preview", slug }       → Betreff und HTML, sendet nichts
// POST { action: "test", slug }          → dieselbe Mail an die Antwortadresse (Betreff mit [Test])
// POST { action: "send", limit? }        → freigegebene Zeilen verschicken
import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const FROM = "Philipp von FamilyMap <noreply@familymap.ch>";
const DAILY_CAP = 20;
const SITE = "https://familymap.ch";
const SEG = { de: "/ausflugsziele", fr: "/fr/excursions", it: "/it/gite", en: "/en/attractions" } as const;
const SUBMIT = { de: "/eintragen", fr: "/fr/proposer", it: "/it/proponi", en: "/en/submit" } as const;
type Lang = keyof typeof SEG;

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

const TX: Record<Lang, { subject: (n: string) => string; hello: string; intro: (n: string) => string; free: string; submit: string; badge: string; code: string; bye: string; foot: (n: string) => string }> = {
  de: {
    subject: (n) => `${n} ist auf FamilyMap`,
    hello: "Guten Tag",
    intro: (n) => `Wir haben «${n}» auf FamilyMap aufgenommen, einer kostenlosen Übersicht über Ausflüge, Kinderwanderungen und Kinderangebote in der ganzen Schweiz:`,
    free: "Für Sie ist das kostenlos und unverbindlich. Die Angaben stammen von Ihrer Website und verlinken direkt dorthin. Falls etwas nicht stimmt oder Sie nicht aufgeführt sein möchten, genügt eine kurze Antwort auf diese Mail.",
    submit: "Führungen, Workshops, Ferienangebote oder Anlässe für Kinder können Sie kostenlos selbst eintragen:",
    badge: "Wenn Sie Familien zeigen möchten, wo sie weitere Ideen finden, können Sie gerne dieses kleine Badge auf Ihrer Website einbinden:",
    code: "HTML-Code dafür:",
    bye: "Freundliche Grüsse",
    foot: (n) => `Sie erhalten diese Nachricht einmalig, weil ${n} auf FamilyMap aufgeführt ist. Wir schreiben Ihnen nicht automatisch wieder.`,
  },
  fr: {
    subject: (n) => `${n} est sur FamilyMap`,
    hello: "Bonjour,",
    intro: (n) => `Nous avons ajouté « ${n} » sur FamilyMap, un aperçu gratuit des sorties, randonnées et activités pour enfants dans toute la Suisse :`,
    free: "C'est gratuit et sans engagement. Les informations viennent de votre site et renvoient directement vers lui. Si quelque chose est inexact ou si vous préférez ne pas y figurer, une courte réponse à ce message suffit.",
    submit: "Vous pouvez inscrire gratuitement vous-même vos visites guidées, ateliers, offres de vacances ou événements pour enfants :",
    badge: "Si vous souhaitez indiquer aux familles où trouver d'autres idées, vous pouvez intégrer ce petit badge sur votre site :",
    code: "Code HTML :",
    bye: "Meilleures salutations",
    foot: (n) => `Vous recevez ce message une seule fois, parce que ${n} figure sur FamilyMap. Nous ne vous écrirons pas à nouveau automatiquement.`,
  },
  it: {
    subject: (n) => `${n} è su FamilyMap`,
    hello: "Buongiorno,",
    intro: (n) => `abbiamo inserito «${n}» su FamilyMap, una panoramica gratuita di gite, escursioni e attività per bambini in tutta la Svizzera:`,
    free: "È gratuito e senza impegno. Le informazioni provengono dal vostro sito e rimandano direttamente ad esso. Se qualcosa non è corretto o preferite non comparire, basta una breve risposta a questa e-mail.",
    submit: "Visite guidate, laboratori, offerte per le vacanze o eventi per bambini potete inserirli gratuitamente voi stessi:",
    badge: "Se volete indicare alle famiglie dove trovare altre idee, potete inserire questo piccolo badge sul vostro sito:",
    code: "Codice HTML:",
    bye: "Cordiali saluti",
    foot: (n) => `Ricevete questo messaggio una sola volta, perché ${n} figura su FamilyMap. Non vi scriveremo di nuovo automaticamente.`,
  },
  en: {
    subject: (n) => `${n} is on FamilyMap`,
    hello: "Hello,",
    intro: (n) => `We have added “${n}” to FamilyMap, a free overview of family outings, hikes and children's activities across Switzerland:`,
    free: "It is free and without obligation. The details come from your website and link straight to it. If anything is wrong or you would rather not be listed, a short reply to this email is enough.",
    submit: "You can add guided tours, workshops, holiday offers or events for children yourself, for free:",
    badge: "If you would like to show families where to find more ideas, you are welcome to add this small badge to your website:",
    code: "HTML code:",
    bye: "Kind regards",
    foot: (n) => `You are receiving this message once because ${n} is listed on FamilyMap. We will not write to you again automatically.`,
  },
};

function buildMail(lang: Lang, name: string, slug: string) {
  const T = TX[lang];
  const link = `${SITE}${SEG[lang]}/${slug}`;
  const submit = `${SITE}${SUBMIT[lang]}`;
  const badge = `${SITE}/badge/familymap-${lang}.svg`;
  const alt = { de: "Entdeckt auf FamilyMap", fr: "À découvrir sur FamilyMap", it: "Da scoprire su FamilyMap", en: "Discovered on FamilyMap" }[lang];
  const code = `<a href="${link}"><img src="${badge}" width="220" height="56" alt="${alt}"></a>`;
  const p = (s: string) => `<p style="margin:0 0 14px">${s}</p>`;
  const a = (u: string) => `<a href="${u}">${esc(u)}</a>`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#1f2a2e;max-width:600px">
${p(esc(T.hello))}
${p(`${esc(T.intro(name))}<br>${a(link)}`)}
${p(esc(T.free))}
${p(`${esc(T.submit)}<br>${a(submit)}`)}
${p(`${esc(T.badge)}<br>${a(badge)}`)}
${p(esc(T.code))}
<pre style="margin:0 0 14px;padding:10px 12px;background:#f3f5f4;border-radius:8px;font-size:12px;white-space:pre-wrap;word-break:break-all">${esc(code)}</pre>
${p(`${esc(T.bye)}<br>Philipp<br>FamilyMap · <a href="${SITE}">familymap.ch</a>`)}
<p style="margin:24px 0 0;font-size:12px;color:#6b7a7f">${esc(T.foot(name))}</p>
</div>`;
  return { subject: T.subject(name), html, link };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const ka = sb.schema("kinderagenda");
  const body = await req.json().catch(() => ({}));
  const action = String(body.action ?? "");

  const { data: rt } = await sb.from("app_settings").select("value").eq("key", "familymap_outreach_reply_to").maybeSingle();
  const replyTo = String(rt?.value ?? "").trim();
  if (!replyTo.includes("@")) return json({ error: "familymap_outreach_reply_to fehlt" }, 500);

  const resend = async (to: string, subject: string, html: string) => {
    const key = Deno.env.get("RESEND_API_KEY");
    if (!key) throw new Error("RESEND_API_KEY missing");
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [to], subject, html, reply_to: replyTo,
        headers: { "List-Unsubscribe": `<mailto:${replyTo}?subject=Keine%20Mails%20von%20FamilyMap>` }, tags: [{ name: "kind", value: "outreach" }] }),
    });
    const t = await r.text();
    if (!r.ok) throw new Error(`Resend ${r.status}: ${t.slice(0, 300)}`);
    return (JSON.parse(t) as { id?: string }).id ?? null;
  };

  const attraction = async (slug: string) => {
    const { data } = await ka.from("attractions").select("slug,name,status").eq("slug", slug).maybeSingle();
    return data && data.status === "published" ? data as { slug: string; name: string } : null;
  };

  if (action === "preview" || action === "test") {
    const slug = String(body.slug ?? "");
    const a = await attraction(slug);
    if (!a) return json({ error: "Ausflugsziel nicht gefunden oder nicht veröffentlicht" }, 404);
    const { data: row } = await ka.from("outreach").select("lang,email").eq("attraction_slug", slug).maybeSingle();
    const lang = ((body.lang ?? row?.lang ?? "de") as Lang) in SEG ? (body.lang ?? row?.lang ?? "de") as Lang : "de";
    const m = buildMail(lang, a.name, a.slug);
    if (action === "preview") return json({ to: row?.email ?? null, lang, ...m });
    const id = await resend(replyTo, `[Test] ${m.subject}`, m.html);
    return json({ ok: true, sent_to: "reply_to", resend_id: id, lang });
  }

  if (action === "send") {
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString(); // gleitend 24 Stunden
    const { count } = await ka.from("outreach").select("id", { count: "exact", head: true }).eq("status", "sent").gte("sent_at", since);
    const room = Math.max(0, Math.min(DAILY_CAP - (count ?? 0), Number(body.limit ?? DAILY_CAP)));
    if (!room) return json({ ok: true, sent: 0, note: `Tageslimit ${DAILY_CAP} erreicht` });
    const { data: rows } = await ka.from("outreach").select("*").eq("status", "approved").order("approved_at").limit(room);
    const out: unknown[] = [];
    for (const r of rows ?? []) {
      // Zeile zuerst belegen, damit zwei Aufrufe nie doppelt senden.
      const { data: claimed } = await ka.from("outreach").update({ status: "sent", sent_at: new Date().toISOString() }).eq("id", r.id).eq("status", "approved").select("id");
      if (!claimed?.length) continue;
      const a = await attraction(r.attraction_slug);
      if (!a) { await ka.from("outreach").update({ status: "skipped", sent_at: null, error: "nicht veröffentlicht" }).eq("id", r.id); continue; }
      const m = buildMail(r.lang as Lang, a.name, a.slug);
      try {
        const id = await resend(r.email, m.subject, m.html);
        await ka.from("outreach").update({ resend_id: id, error: null }).eq("id", r.id);
        out.push({ slug: r.attraction_slug, ok: true });
      } catch (e) {
        await ka.from("outreach").update({ status: "failed", sent_at: null, error: String(e).slice(0, 500) }).eq("id", r.id);
        out.push({ slug: r.attraction_slug, ok: false, error: String(e).slice(0, 200) });
        continue;
      }
      // Studio → People (die Mail ist draussen; ein Fehler hier darf sie nie als „nicht gesendet“ markieren)
      try {
        let contactId = r.contact_id as string | null;
        if (!contactId) {
          contactId = crypto.randomUUID();
          await sb.from("social_studio_contacts").insert({ id: contactId, account_key: "linkedin:philipp", display_name: a.name, platform: "email", email: r.email,
            status: "contacted", notes: `Veranstalter auf FamilyMap: ${m.link}\nMail über Resend (kinderagenda-outreach).`, categories: ["tourism_partner"],
            organization: a.name, brand_keys: ["familymap"], created_source: "familymap_outreach" });
          await ka.from("outreach").update({ contact_id: contactId }).eq("id", r.id);
        } else {
          await sb.from("social_studio_contacts").update({ status: "contacted", email: r.email }).eq("id", contactId);
        }
        await sb.from("social_studio_contact_touches").insert({ id: crypto.randomUUID(), contact_id: contactId, kind: "message", body: `Mail über Resend: ${m.subject}`, created_source: "familymap_outreach" });
      } catch (e) { console.error("people", r.attraction_slug, e); }
    }
    return json({ ok: true, sent: out.filter((x) => (x as { ok: boolean }).ok).length, results: out });
  }

  return json({ error: "action: preview | test | send" }, 400);
});
