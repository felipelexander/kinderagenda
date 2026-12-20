import type { DayCamp } from "./data";
import type { DcLang } from "./site";
import { formatAge, formatPrice, formatRange } from "../../../src/lib/i18n";

export const pathFor = (c: DayCamp, lang: DcLang) =>
  (lang === "fr" ? "/fr" : "") + "/camp/" + encodeURIComponent(c.slug);

const topics = [
  ["Technik", "Technologie", /lego|candli|videospiel|retro arcade|robot|techni|cod(e|ing)|programm|informat|digital|science/i],
  ["Sport", "Sport", /sport|ball|foot|tennis|schwimm|natation|kletter|escalade|bike|velo|ski|reit|cheval|hockey|surf/i],
  ["Natur", "Nature", /natur|wald|forêt|outdoor|bauern|ferme|animal|tier|montagne|abenteuer/i],
  ["Kreativität", "Création", /film|hörspiel|cotillons|réveillon enchanté|kreativ|créati|kunst|mus[ií]|theat|théât|dance|tanz|danse|zirkus|cirque|malen|dessin/i],
  ["Sprachen", "Langues", /sprach|langue|englisch|anglais|französisch|français|allemand/i],
] as const;

// Redaktionelle Suchhilfe anhand von Titel und Kategorie, keine Anbieterangabe.
export function topic(c: DayCamp, lang: DcLang) {
  const match = topics.find(([, , pattern]) => pattern.test([c.title, ...c.categories].join(" ")));
  return match?.[lang === "fr" ? 1 : 0] ?? (lang === "fr" ? "Autres" : "Weitere");
}

const swiss = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich" });
const day = (s: string) => swiss.format(new Date(s));

export function entry(c: DayCamp, lang: DcLang) {
  const fr = lang === "fr";
  const dates = c.dates?.length ? c.dates : [c];
  return {
    id: c.slug, title: c.title, url: pathFor(c, lang), topic: topic(c, lang),
    lat: c.lat, lon: c.lon, min: c.age_min, max: c.age_max, price: c.price_chf,
    lunch: c.lunch_included, half: c.half_day,
    search: [c.title, c.zip, c.locality, c.canton, c.venue_name, c.organizer_name].join(" "),
    periods: dates.map(d => ({
      start: day(d.starts_at), end: day(d.ends_at || d.starts_at),
      label: formatRange(lang,d.starts_at,d.ends_at,true),
      href: d.registration_url ?? d.source_url,
    })),
    rows: [
      [fr ? "Lieu" : "Ort", [c.locality, c.canton].filter(Boolean).join(" · ")],
      [fr ? "Dates" : "Termine", dates.map(d => formatRange(lang,d.starts_at,d.ends_at,true)).join(" / ")],
      [fr ? "Âge" : "Alter", formatAge(lang,c.age_min,c.age_max)],
      [fr ? "Prix" : "Preis", formatPrice(lang,c.price_chf,c.price_note)],
      [fr ? "Horaires" : "Zeiten", c.day_start && c.day_end && c.day_start.slice(0,5)+"–"+c.day_end.slice(0,5)],
      [fr ? "Repas inclus" : "Mittagessen inklusive", c.lunch_included == null ? null : c.lunch_included ? (fr ? "Oui" : "Ja") : (fr ? "Non" : "Nein")],
      [fr ? "Organisation" : "Anbieter", c.organizer_name],
    ]
  };
}
export type Entry = ReturnType<typeof entry>;
