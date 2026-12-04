// Zentrale Inbox: Meldungen von FamilyMap landen dort, wo alle Anfragen der Projekte landen (AccoHub).
//
// - Hub-Glocke: eine Zeile in public.admin_notifications mit app = 'familymap' (so machen es alle Projekte).
// - E-Mail: an dieselbe zentrale Empfängerliste wie booking-api create-inquiry –
//   app_settings 'inquiry_notification_emails_familymap', sonst 'inquiry_notification_emails', sonst info@frilingue.ch.
//   So ändert man die Adresse an einer Stelle für alle Projekte, ohne Deploy.
// Fehler hier werden protokolliert und nie an den Besucher weitergegeben: die Eingabe ist dann schon gespeichert.

import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const APP = "familymap";
// Absender: colivingadrenalin.ch ist bei Resend verifiziert (getestet 4.12.2026: check-model-versions mailt damit;
// frilingue.ch und coliving.ch geben 403). Sobald eine eigene Domain verifiziert ist, hier umstellen.
const FROM = "FamilyMap <noreply@colivingadrenalin.ch>";
const FALLBACK = ["info@frilingue.ch"];
const pub = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

export async function centralRecipients(): Promise<string[]> {
  const sb = pub();
  for (const key of [`inquiry_notification_emails_${APP}`, "inquiry_notification_emails"]) {
    const { data } = await sb.from("app_settings").select("value").eq("key", key).maybeSingle();
    const list = String(data?.value ?? "").split(",").map((a) => a.trim()).filter((a) => a.includes("@"));
    if (list.length) return list;
  }
  return FALLBACK;
}

export async function sendMail(to: string[], subject: string, html: string, replyTo?: string | null) {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) throw new Error("RESEND_API_KEY missing");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to, subject, html, ...(replyTo && { reply_to: replyTo }) }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
}

// Hub-Glocke + Mail an die zentrale Inbox. Kein insert().select(); id selbst gesetzt.
export async function notifyCentral(o: { title: string; message: string; type: "inquiry" | "info"; link?: string | null; html: string; replyTo?: string | null; metadata?: Record<string, unknown> }) {
  try {
    const { error } = await pub().from("admin_notifications").insert({
      id: crypto.randomUUID(), app: APP, type: o.type, title: o.title, message: o.message.slice(0, 1000), link: o.link ?? null, metadata: o.metadata ?? {},
    });
    if (error) console.error("admin_notifications", error);
  } catch (e) { console.error("admin_notifications", e); }
  try { await sendMail(await centralRecipients(), o.title, o.html, o.replyTo); }
  catch (e) { console.error("mail", e); }
}
