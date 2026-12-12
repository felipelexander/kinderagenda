// Unsere eigenen Familienwochen (Family Hostel) als Angebotskarte: live aus der Hub-Angebotsliste (get-offers, dieselben
// Regeln wie /programm), beim täglichen Build geholt. Keine eigene Liste pflegen. Preise zeigen wir nicht: die Liste
// führt sie uneinheitlich ("35", "ab CHF 100 pro Person"), und eine Zahl ohne Einheit wäre geraten.
import type { Lang } from "./types";

export interface OwnOffer { title: string; start: string; end: string; place: string; canton: "GL" | "VS" | null; link: string; image: string | null; mixedGroup: boolean }

const ENDPOINT = "https://agabxkqmhuzkvorxopkw.supabase.co/functions/v1/get-offers?scope=network";
const HORIZON_DAYS = 180;
let cache: Promise<OwnOffer[]> | null = null;

const cantonOf = (place: string): OwnOffer["canton"] =>
  /braunwald/i.test(place) ? "GL" : /liddes|bourg-saint-pierre|entremont|orsières/i.test(place) ? "VS" : null;

export function loadOwnOffers(): Promise<OwnOffer[]> {
  cache ??= (async () => {
    try {
      const r = await fetch(ENDPOINT);
      if (!r.ok) throw new Error(`get-offers ${r.status}`);
      const { offers } = await r.json();
      const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Zurich" });
      const until = new Date(Date.now() + HORIZON_DAYS * 864e5).toISOString().slice(0, 10);
      return (offers as any[])
        .filter((o) => o.sites?.includes("family-hostel.ch") && !/daycamp/i.test(o.title) && o.end >= today && o.start <= until)
        .map((o) => ({ title: o.title, start: o.start, end: o.end, place: o.place ?? "", canton: cantonOf(o.place ?? ""), link: "https://family-hostel.ch/", image: o.image ?? null, mixedGroup: !!o.mixedGroup }))
        .sort((a, b) => a.start.localeCompare(b.start));
    } catch (e) {
      console.warn("[ownOffers] keine Angebote geladen:", (e as Error).message);
      return []; // ohne Angebote verschwindet die Karte, der Build läuft weiter
    }
  })();
  return cache;
}

export const OO_T: Record<Lang, { label: string; title: string; mixed: string; cta: string; range: (a: string, b: string) => string }> = {
  de: { label: "Unser eigenes Angebot – von den Machern von FamilyMap", title: "Familienwochen in den Bergen", mixed: "gemischte Gruppe", cta: "Mehr zum Family Hostel", range: (a, b) => `${a} – ${b}` },
  fr: { label: "Notre propre offre – par l'équipe de FamilyMap", title: "Semaines en famille à la montagne", mixed: "groupe mixte", cta: "En savoir plus sur le Family Hostel", range: (a, b) => `${a} – ${b}` },
  it: { label: "La nostra offerta – dal team di FamilyMap", title: "Settimane per famiglie in montagna", mixed: "gruppo misto", cta: "Scopri il Family Hostel", range: (a, b) => `${a} – ${b}` },
  en: { label: "Our own offer – from the team behind FamilyMap", title: "Family weeks in the mountains", mixed: "mixed group", cta: "More about the Family Hostel", range: (a, b) => `${a} – ${b}` },
};
