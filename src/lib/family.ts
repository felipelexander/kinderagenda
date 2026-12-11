// Eltern-Konto im Browser: Schalter, Sitzung, Aufrufe an die Edge Function kinderagenda-account.
// Alles hier läuft nur im Browser (Client-Skripte). Die Website selbst bleibt statisch;
// ob eine Funktion sichtbar ist, entscheidet zur Laufzeit kinderagenda.feature_flags – Freischalten braucht keinen Neubau.
import type { Lang } from "./types";

export const ACCOUNT_ENDPOINT = `${import.meta.env.PUBLIC_SUPABASE_URL ?? "https://agabxkqmhuzkvorxopkw.supabase.co"}/functions/v1/kinderagenda-account`;
export const ACCOUNT_PATH: Record<Lang, string> = { de: "/konto", fr: "/fr/compte", it: "/it/conto", en: "/en/account" };

export type Flags = Partial<Record<"login" | "watchlist" | "reminders" | "weekly_mail" | "going" | "market" | "family_events" | "messages" | "groups" | "stories" | "talks", boolean>>;

const KEY_TOKEN = "fm_session", KEY_FLAGS = "fm_flags";
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string | null) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* privat */ } };

export const session = { get: () => get(KEY_TOKEN), set: (t: string | null) => set(KEY_TOKEN, t) };

export async function call<T = any>(action: string, body: Record<string, unknown> = {}): Promise<{ status: number; data: T & { ok: boolean; error?: string } }> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const t = session.get();
  if (t) headers["x-fm-session"] = t;
  try {
    const r = await fetch(ACCOUNT_ENDPOINT, { method: "POST", headers, body: JSON.stringify({ action, ...body }) });
    const data = await r.json().catch(() => ({ ok: false, error: "server" }));
    if (r.status === 401) session.set(null);
    return { status: r.status, data };
  } catch {
    return { status: 0, data: { ok: false, error: "network" } as any };
  }
}

// Schalter: 30 Minuten im Browser gemerkt, damit nicht jeder Seitenaufruf die Funktion weckt.
export async function loadFlags(force = false): Promise<Flags> {
  const cached = get(KEY_FLAGS);
  if (!force && cached) {
    try { const c = JSON.parse(cached); if (Date.now() - c.at < 30 * 60e3) return c.flags; } catch { /* neu laden */ }
  }
  try {
    const r = await fetch(ACCOUNT_ENDPOINT);
    const d = await r.json();
    const flags = (d?.flags ?? {}) as Flags;
    set(KEY_FLAGS, JSON.stringify({ at: Date.now(), flags }));
    return flags;
  } catch { return {}; }
}

// Elemente mit data-fm-flag="watchlist" (o. ä.) erst zeigen, wenn der Schalter an ist.
export async function revealFlagged() {
  const els = document.querySelectorAll<HTMLElement>("[data-fm-flag]");
  if (!els.length) return {};
  const f = await loadFlags();
  els.forEach((el) => { if (f[el.dataset.fmFlag as keyof Flags]) el.hidden = false; });
  return f;
}

export const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
